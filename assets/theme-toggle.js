const themeToggle = document.querySelector("#themeToggle");
const themeMeta = document.querySelector('meta[name="theme-color"]');
const mobileMedia = window.matchMedia("(max-width: 767px)");
const reducedMotionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
const themeVideos = Array.from(document.querySelectorAll("[data-theme-video]"));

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

  themeVideos.forEach((video) => {
    const videoUrl = isLight ? video.dataset.lightSrc : video.dataset.darkSrc;
    const shouldPause = !videoUrl || mobileMedia.matches || reducedMotionMedia.matches;

    if (shouldPause) {
      if (!video.paused) video.pause();
      if (video.hasAttribute("src")) video.removeAttribute("src");
      if (video.hasAttribute("autoplay")) video.removeAttribute("autoplay");
      return;
    }

    if (!video.hasAttribute("src") || !video.currentSrc.endsWith(videoUrl)) {
      video.src = videoUrl;
      video.load();
      video.play().catch(() => {});
    }
  });
}

function syncTheme() {
  applyThemeIcons(document.documentElement.classList.contains("light"));
}

syncTheme();

if (typeof mobileMedia.addEventListener === "function") {
  mobileMedia.addEventListener("change", syncTheme);
  reducedMotionMedia.addEventListener("change", syncTheme);
} else {
  mobileMedia.addListener(syncTheme);
  reducedMotionMedia.addListener(syncTheme);
}

themeToggle?.addEventListener("click", () => {
  const isLight = document.documentElement.classList.toggle("light");
  localStorage.setItem("theme", isLight ? "light" : "dark");
  syncTheme();
});
