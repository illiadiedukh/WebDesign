const lazyFrames = Array.from(document.querySelectorAll("iframe[data-lazy-src]"));

function loadLazyFrame(frame) {
  if (!frame.dataset.lazySrc || frame.src) return;
  frame.src = frame.dataset.lazySrc;
  frame.removeAttribute("data-lazy-src");
}

if ("IntersectionObserver" in window) {
  const frameObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      loadLazyFrame(entry.target);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "300px 0px" });

  lazyFrames.forEach((frame) => frameObserver.observe(frame));
} else {
  lazyFrames.forEach(loadLazyFrame);
}
