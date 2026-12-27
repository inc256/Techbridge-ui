import { useEffect, useRef, useState } from "react";
import { init } from "pptx-preview";
import { ArrowLeft, ArrowRight } from "lucide-react";

type PptViewerProps = {
  fileUrl: string;
};

export function PptViewer({ fileUrl }: PptViewerProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const previewerRef = useRef<ReturnType<typeof init> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [slideCount, setSlideCount] = useState(0);

  const goToSlide = (nextIndex: number) => {
    const previewer = previewerRef.current;
    if (!previewer || nextIndex < 0 || nextIndex >= previewer.slideCount) return;
    previewer.renderSingleSlide(nextIndex);
    setCurrentSlide(nextIndex + 1);
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    const container = containerRef.current;
    if (!viewport || !container) return;

    let cancelled = false;
    let file: ArrayBuffer | null = null;
    let previewer: ReturnType<typeof init> | null = null;
    setError(null);
    setCurrentSlide(0);
    setSlideCount(0);

    const renderPresentation = async () => {
      if (!file || cancelled) return;
      const viewportWidth = viewport.clientWidth;
      const viewportHeight = viewport.clientHeight;
      if (viewportWidth <= 0 || viewportHeight <= 0) return;

      if (previewer) {
        previewer.destroy();
        previewerRef.current = null;
        setCurrentSlide(0);
        setSlideCount(0);
      }
      container.replaceChildren();

      try {
        previewer = init(container, {
          mode: "slide",
          width: viewportWidth,
          height: viewportHeight,
        });
        await previewer.load(file);
        const slideRatio = previewer.pptx.width / previewer.pptx.height;
        const slideWidth = Math.floor(Math.min(viewportWidth, viewportHeight * slideRatio));
        const slideHeight = Math.floor(slideWidth / slideRatio);
        if (slideWidth <= 0 || slideHeight <= 0) return;
        previewer.options.width = slideWidth;
        previewer.options.height = slideHeight;
        container.style.width = `${slideWidth}px`;
        container.style.height = `${slideHeight}px`;
        await previewer.preview(file);
        if (cancelled) return;
        previewerRef.current = previewer;
        container
          .querySelectorAll(".pptx-preview-wrapper-next, .pptx-preview-wrapper-pagination")
          .forEach((control) => control.remove());
        setCurrentSlide(previewer.currentIndex + 1);
        setSlideCount(previewer.slideCount);
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Unable to preview this presentation.");
        }
      }
    };

    const resizeObserver = new ResizeObserver(() => void renderPresentation());
    resizeObserver.observe(viewport);

    void fetch(fileUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`Unable to load presentation (${response.status}).`);
        return response.arrayBuffer();
      })
      .then((buffer) => {
        if (cancelled) return;
        file = buffer;
        return renderPresentation();
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Unable to preview this presentation.");
        }
      });

    return () => {
      cancelled = true;
      resizeObserver.disconnect();
      previewer?.destroy();
      if (previewerRef.current === previewer) previewerRef.current = null;
      container.style.width = "";
      container.style.height = "";
      container.replaceChildren();
    };
  }, [fileUrl]);

  return (
    <div
      ref={viewportRef}
      className="relative flex h-full min-h-0 min-w-0 items-center justify-center overflow-hidden bg-slate-100"
      role="region"
      aria-label="PowerPoint presentation"
      aria-roledescription="carousel"
    >
      <div ref={containerRef} className="ppt-preview shrink-0" />
      {slideCount > 1 && !error && (
        <>
          <button
            type="button"
            onClick={() => goToSlide(currentSlide - 2)}
            disabled={currentSlide <= 1}
            aria-label="Previous slide"
            title="Previous slide"
            className="absolute left-3 top-1/2 z-20 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-slate-900/70 text-white shadow-lg backdrop-blur transition hover:bg-slate-900/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-40 sm:left-5 sm:h-12 sm:w-12"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => goToSlide(currentSlide)}
            disabled={currentSlide >= slideCount}
            aria-label="Next slide"
            title="Next slide"
            className="absolute right-3 top-1/2 z-20 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-slate-900/70 text-white shadow-lg backdrop-blur transition hover:bg-slate-900/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-40 sm:right-5 sm:h-12 sm:w-12"
          >
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <span
            className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-slate-900/75 px-3 py-1 text-xs font-medium tabular-nums text-white shadow backdrop-blur"
            aria-live="polite"
            aria-atomic="true"
          >
            Slide {currentSlide} of {slideCount}
          </span>
        </>
      )}
      {error && (
        <div className="absolute inset-0 grid place-items-center bg-slate-100 p-6 text-center text-sm text-slate-600">
          {error}
        </div>
      )}
    </div>
  );
}
