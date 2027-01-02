export type Theme = "light" | "dark" | "system";

declare global {
  interface Window {
    initialTheme?: Theme;
    setTheme: (theme: Theme) => void;
  }
}

const media = window.matchMedia("(prefers-color-scheme: light)");
let current: Theme = window.initialTheme ?? "system";

function apply() {
  const dark = current === "dark" || (current === "system" && media.matches);
  document.documentElement.classList.toggle("dark", dark);
}

window.setTheme = (theme) => {
  current = theme;
  apply();
};

media.addEventListener("change", apply);
apply();
