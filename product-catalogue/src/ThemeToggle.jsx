import { useTheme } from "./ThemeContext";

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === "light" ? "dark" : "light";

  return (
    <button
      type="button"
      className="theme-toggle transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      aria-pressed={theme === "dark"}
      onClick={toggleTheme}
    >
      Switch to {nextTheme} mode
    </button>
  );
}

export default ThemeToggle;
