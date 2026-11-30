const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const typewriter = document.querySelector("[data-typewriter]");

if (typewriter) {
  const heading = typewriter.closest("h1");
  let hasStarted = false;

  const startTypewriter = () => {
    if (hasStarted) return;
    hasStarted = true;

    if (prefersReducedMotion.matches) return;

    const characters = Array.from(typewriter.textContent.trim());
    typewriter.textContent = "";
    typewriter.classList.add("is-typing");

    let index = 0;
    const typeNextCharacter = () => {
      typewriter.textContent += characters[index];
      index += 1;

      if (index < characters.length) {
        window.setTimeout(typeNextCharacter, 65);
      } else {
        typewriter.classList.remove("is-typing");
      }
    };

    typeNextCharacter();
  };

  if ("IntersectionObserver" in window && heading) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        startTypewriter();
        observer.disconnect();
      }
    }, { threshold: 0.2 });

    observer.observe(heading);
  } else {
    startTypewriter();
  }
}

const historySlider = document.querySelector("[data-history-slider]");

if (historySlider) {
  const viewport = historySlider.querySelector("[data-slider-viewport]");
  const slides = Array.from(historySlider.querySelectorAll("[data-history-slide]"));
  const pagination = historySlider.querySelector("[data-slider-pagination]");
  const controls = historySlider.querySelector("[data-slider-controls]");
  const previousButton = historySlider.querySelector("[data-slider-prev]");
  const nextButton = historySlider.querySelector("[data-slider-next]");

  if (viewport && slides.length && pagination && controls && previousButton && nextButton) {
    let activeIndex = 0;
    let scrollFrame = 0;
    let resizeFrame = 0;
    let slideOffsets = [];
    let paginationButtons = [];

    const getVisibleCount = () =>
      Number.parseInt(getComputedStyle(viewport).getPropertyValue("--history-visible-count"), 10) || 3;
    const getLastStart = () => Math.max(0, slides.length - getVisibleCount());

    const updateSlideOffsets = () => {
      slideOffsets = slides.map((slide) => slide.offsetLeft);
    };

    const renderPagination = () => {
      pagination.setAttribute("role", "group");
      pagination.replaceChildren();
      paginationButtons = Array.from({ length: getLastStart() + 1 }, (_, index) => {
        const button = document.createElement("button");
        const lastVisible = Math.min(index + getVisibleCount(), slides.length);
        button.type = "button";
        button.className = "history-slider-dot";
        button.setAttribute("aria-label", `Показати події ${index + 1}–${lastVisible}`);
        button.addEventListener("click", () => goToSlide(index));
        pagination.append(button);
        return button;
      });
    };

    const updateActiveSlide = (index) => {
      activeIndex = Math.max(0, Math.min(index, getLastStart()));
      const visibleCount = getVisibleCount();

      slides.forEach((slide, slideIndex) => {
        const isVisible = slideIndex >= activeIndex && slideIndex < activeIndex + visibleCount;
        slide.setAttribute("aria-hidden", String(!isVisible));
        slide.inert = !isVisible;
        slide.setAttribute("aria-label", `${slideIndex + 1} з ${slides.length}`);
      });

      paginationButtons.forEach((button, index) => {
        const isActive = index === activeIndex;
        button.setAttribute("aria-current", String(isActive));
        button.classList.toggle("is-active", isActive);
      });

      previousButton.disabled = activeIndex === 0;
      nextButton.disabled = activeIndex === getLastStart();
    };

    function goToSlide(index) {
      const nextIndex = Math.max(0, Math.min(index, getLastStart()));
      updateActiveSlide(nextIndex);
      const left = slideOffsets[nextIndex] || 0;
      if (typeof viewport.scrollTo === "function") {
        viewport.scrollTo({
          left,
          behavior: prefersReducedMotion.matches ? "auto" : "smooth",
        });
      } else {
        viewport.scrollLeft = left;
      }
    }

    previousButton.addEventListener("click", () => goToSlide(activeIndex - 1));
    nextButton.addEventListener("click", () => goToSlide(activeIndex + 1));

    viewport.addEventListener("scroll", () => {
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      scrollFrame = window.requestAnimationFrame(() => {
        const closestIndex = slideOffsets.reduce((closest, offset, index) => {
          const currentDistance = Math.abs(offset - viewport.scrollLeft);
          const closestDistance = Math.abs(slideOffsets[closest] - viewport.scrollLeft);
          return currentDistance < closestDistance ? index : closest;
        }, 0);

        updateActiveSlide(closestIndex);
        scrollFrame = 0;
      });
    }, { passive: true });

    viewport.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goToSlide(activeIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goToSlide(activeIndex + 1);
      }
    });

    window.addEventListener("resize", () => {
      if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(() => {
        updateSlideOffsets();
        renderPagination();
        goToSlide(activeIndex);
        resizeFrame = 0;
      });
    }, { passive: true });

    updateSlideOffsets();
    renderPagination();
    updateActiveSlide(0);
    controls.hidden = false;
  }
}

let fancyboxLoadPromise;

function loadFancybox() {
  if (window.Fancybox) return Promise.resolve(window.Fancybox);
  if (fancyboxLoadPromise) return fancyboxLoadPromise;

  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = "https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0/dist/fancybox/fancybox.css";
  stylesheet.crossOrigin = "anonymous";
  stylesheet.referrerPolicy = "no-referrer";
  document.head.append(stylesheet);

  fancyboxLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0/dist/fancybox/fancybox.umd.js";
    script.crossOrigin = "anonymous";
    script.referrerPolicy = "no-referrer";
    script.onload = () => resolve(window.Fancybox);
    script.onerror = reject;
    document.body.append(script);
  });

  return fancyboxLoadPromise;
}

const fancyboxLinks = document.querySelectorAll("[data-fancybox]");

if (fancyboxLinks.length) {
  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-fancybox]");
    if (!link) return;

    event.preventDefault();
    loadFancybox()
      .then((Fancybox) => {
        Fancybox.show(
          [{ src: link.href, caption: link.dataset.caption || undefined }],
          {
            showClass: "f-fadeIn",
            hideClass: "f-fadeOut",
            zoomEffect: false,
            Images: {
              initialSize: "fit",
              zoom: true,
            },
          }
        );
      })
      .catch(() => {
        window.location.assign(link.href);
      });
  });
}
