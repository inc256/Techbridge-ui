import { Link } from "@tanstack/react-router";

export function Logo({ variant = "default" }: { variant?: "default" | "light" }) {
  return (
    <Link to="/" className="flex items-center" aria-label="TechBridge Skills Hub">
      <img
        src="/techbridge-logo.png"
        alt="TechBridge Skills Hub"
        className={variant === "light" ? "h-10 w-auto brightness-0 invert" : "h-10 w-auto"}
      />
    </Link>
  );
}
