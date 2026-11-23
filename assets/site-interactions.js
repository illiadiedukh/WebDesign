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
    let paginationButtons = [];

    const getVisibleCount = () =>
      Number.parseInt(getComputedStyle(viewport).getPropertyValue("--history-visible-count"), 10) || 3;
    const getLastStart = () => Math.max(0, slides.length - getVisibleCount());

    const renderPagination = () => {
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
      const viewportLeft = viewport.getBoundingClientRect().left;
      updateActiveSlide(nextIndex);
      viewport.scrollTo({
        left: viewport.scrollLeft + slides[nextIndex].getBoundingClientRect().left - viewportLeft,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      });
    }

    previousButton.addEventListener("click", () => goToSlide(activeIndex - 1));
    nextButton.addEventListener("click", () => goToSlide(activeIndex + 1));

    viewport.addEventListener("scroll", () => {
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      scrollFrame = window.requestAnimationFrame(() => {
        const viewportLeft = viewport.getBoundingClientRect().left;
        const closestIndex = slides.reduce((closest, slide, index) => {
          const currentDistance = Math.abs(slide.getBoundingClientRect().left - viewportLeft);
          const closestDistance = Math.abs(slides[closest].getBoundingClientRect().left - viewportLeft);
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
      renderPagination();
      goToSlide(activeIndex);
    }, { passive: true });

    renderPagination();
    updateActiveSlide(0);
    controls.hidden = false;
  }
}

if (window.Fancybox) {
  window.Fancybox.bind("[data-fancybox]", {
    showClass: "f-fadeIn",
    hideClass: "f-fadeOut",
    zoomEffect: false,
    Images: {
      initialSize: "fit",
      zoom: true,
    },
  });
}
