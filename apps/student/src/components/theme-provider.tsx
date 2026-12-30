import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { EmeraldThemeSelect } from "../../../emerald-ui";

type ThemeMode = "light" | "dark" | "system";

const ThemeContext = createContext<{
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
} | null>(null);

const THEME_STORAGE_KEY = "emerald-ui-theme";
const LEGACY_THEME_STORAGE_KEY = "bridge-skills-theme";

function getStoredTheme(): ThemeMode {
  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (storedTheme === "light" || storedTheme === "dark" || storedTheme === "system") return storedTheme;
  const legacyTheme = window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
  return legacyTheme === "light" || legacyTheme === "dark" || legacyTheme === "system" ? legacyTheme : "system";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme);

  useLayoutEffect(() => {
    const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const isDark = theme === "dark" || (theme === "system" && colorScheme.matches);
      const resolvedTheme = isDark ? "dark" : "light";
      document.documentElement.classList.toggle("dark", isDark);
      document.documentElement.dataset.theme = resolvedTheme;
      document.documentElement.style.colorScheme = resolvedTheme;
    };

    applyTheme();
    if (theme === "system") colorScheme.addEventListener("change", applyTheme);

    return () => colorScheme.removeEventListener("change", applyTheme);
  }, [theme]);

  useLayoutEffect(() => {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function ThemeSelect() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("ThemeSelect must be rendered inside ThemeProvider");
  return <EmeraldThemeSelect theme={context.theme} onChange={context.setTheme} />;
}

export function ThemeSettings() {
  return (
    <section className="card-surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Appearance</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose light, dark, or follow your device setting.
        </p>
      </div>
      <ThemeSelect />
    </section>
  );
}
