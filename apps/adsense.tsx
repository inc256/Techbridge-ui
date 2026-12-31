import { useEffect, useRef, useState } from "react";

type AdPlacement = "horizontal" | "vertical" | "in-content";

const AD_CLIENT = "ca-pub-1297536025526584";

const AD_SLOTS: Record<AdPlacement, string> = {
  horizontal: "9688738311",
  vertical: "1479075806",
  "in-content": "8275730082",
};

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdSenseSlot({
  placement,
  className = "",
}: {
  placement: AdPlacement;
  className?: string;
}) {
  const initialized = useRef(false);
  const adRef = useRef<HTMLModElement | null>(null);
  const [adState, setAdState] = useState<"pending" | "filled" | "hidden">("pending");

  useEffect(() => {
    const ad = adRef.current;
    if (!ad) return;

    const timeoutId = window.setTimeout(() => {
      if (ad.getAttribute("data-ad-status") !== "filled") setAdState("hidden");
    }, 5000);
    const updateAdState = () => {
      const status = ad.getAttribute("data-ad-status");
      if (status === "filled") {
        setAdState("filled");
        window.clearTimeout(timeoutId);
      } else if (status === "unfilled") {
        setAdState("hidden");
        window.clearTimeout(timeoutId);
      }
    };
    const observer = new MutationObserver(updateAdState);
    observer.observe(ad, { attributes: true, attributeFilter: ["data-ad-status"] });

    if (!initialized.current) {
      initialized.current = true;
      const adsbygoogle = (window.adsbygoogle = window.adsbygoogle || []);
      adsbygoogle.push({});
    }
    updateAdState();

    return () => {
      observer.disconnect();
      window.clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div
      className={className}
      style={adState === "hidden" ? { display: "none" } : undefined}
      role="complementary"
      aria-label="Advertisement"
    >
      {placement === "in-content" ? (
        <ins
          ref={adRef}
          className="adsbygoogle"
          style={{ display: "block" }}
          data-ad-format="fluid"
          data-ad-layout-key="-fb+5w+4e-db+86"
          data-ad-client={AD_CLIENT}
          data-ad-slot={AD_SLOTS[placement]}
        />
      ) : (
        <ins
          ref={adRef}
          className="adsbygoogle"
          style={{ display: "block" }}
          data-ad-client={AD_CLIENT}
          data-ad-slot={AD_SLOTS[placement]}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      )}
    </div>
  );
}
