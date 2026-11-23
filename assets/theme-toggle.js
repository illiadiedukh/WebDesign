const themeToggle = document.querySelector("#themeToggle");
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyThemeIcons(isLight) {
  const sunIcon = themeToggle?.querySelector(".fa-sun");
  const moonIcon = themeToggle?.querySelector(".fa-moon");

  if (sunIcon) sunIcon.hidden = isLight;
  if (moonIcon) moonIcon.hidden = !isLight;
  themeToggle?.setAttribute(
    "aria-label",
    isLight ? "Переключити на темну тему" : "Переключити на світлу тему"
  );

  if (themeMeta) {
    themeMeta.setAttribute("content", isLight ? "#F8FAFC" : "#0C1112");
  }
}

function syncTheme() {
  applyThemeIcons(document.documentElement.classList.contains("light"));
}

syncTheme();

themeToggle?.addEventListener("click", () => {
  const isLight = document.documentElement.classList.toggle("light");
  localStorage.setItem("theme", isLight ? "light" : "dark");
  syncTheme();
});
