const THEME_STORAGE_KEY = "electroshop-theme";

function getPreferredTheme() {
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function applyTheme(theme) {
  const activeTheme = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", activeTheme);

  document.querySelectorAll("[data-theme-icon]").forEach((element) => {
    element.textContent = activeTheme === "light" ? "Dark" : "Light";
  });

  document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
    button.setAttribute(
      "aria-label",
      activeTheme === "light" ? "Switch to dark mode" : "Switch to light mode"
    );
  });
}

function initializeTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || getPreferredTheme();
  applyTheme(savedTheme);

  document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const nextTheme = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      applyTheme(nextTheme);
    });
  });
}

document.addEventListener("DOMContentLoaded", initializeTheme);
