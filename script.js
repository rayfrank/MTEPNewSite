const root = document.documentElement;
const scenes = [...document.querySelectorAll("[data-scene]")];
const labels = [...document.querySelectorAll("[data-scene-label]")];
const carousel = document.querySelector("[data-carousel]");

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

document.addEventListener("pointermove", (event) => {
  root.style.setProperty("--cursor-x", `${event.clientX}px`);
  root.style.setProperty("--cursor-y", `${event.clientY}px`);
});

function setActiveScene(index, progress) {
  const journey = scenes.length > 1 ? (index + progress) / (scenes.length - 1) : 0;

  root.style.setProperty("--scene", index);
  root.style.setProperty("--scene-progress", progress.toFixed(3));
  root.style.setProperty("--scene-float", (index + progress - 0.5).toFixed(3));
  root.style.setProperty("--journey", clamp(journey, 0, 1).toFixed(3));
  root.dataset.activeScene = String(index);

  scenes.forEach((scene) => {
    scene.classList.toggle("is-active", Number(scene.dataset.scene) === index);
    const rect = scene.getBoundingClientRect();
    const center = rect.top + rect.height * 0.5;
    const distance = (center - window.innerHeight * 0.5) / window.innerHeight;
    const localProgress = clamp(1 - Math.abs(distance), 0, 1);
    const signed = Number(scene.dataset.scene) - (index + progress);
    scene.style.setProperty("--local", localProgress.toFixed(3));
    scene.style.setProperty("--depth", distance.toFixed(3));
    scene.style.setProperty("--signed", signed.toFixed(3));
  });

  labels.forEach((label) => {
    label.classList.toggle("is-active", Number(label.dataset.sceneLabel) === index);
  });
}

function updateImmersiveScroll() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const pageProgress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  root.style.setProperty("--progress", clamp(pageProgress, 0, 1).toFixed(3));

  let activeIndex = 0;
  let activeProgress = 0;
  const viewportAnchor = window.innerHeight * 0.5;

  scenes.forEach((scene) => {
    const rect = scene.getBoundingClientRect();
    const start = window.innerHeight;
    const end = -rect.height;
    const progress = clamp((start - rect.top) / (start - end), 0, 1);

    if (rect.top <= viewportAnchor && rect.bottom >= viewportAnchor) {
      activeIndex = Number(scene.dataset.scene);
      activeProgress = progress;
    }
  });

  setActiveScene(activeIndex, activeProgress);
}

let ticking = false;
function requestScrollUpdate() {
  if (ticking) return;
  ticking = true;
  window.requestAnimationFrame(() => {
    updateImmersiveScroll();
    ticking = false;
  });
}

window.addEventListener("scroll", requestScrollUpdate, { passive: true });
window.addEventListener("resize", requestScrollUpdate);
window.addEventListener("load", () => {
  updateImmersiveScroll();
  window.setTimeout(updateImmersiveScroll, 120);
});
updateImmersiveScroll();

if (carousel) {
  const cards = [...carousel.querySelectorAll(".catalogue-card")];
  const prev = carousel.querySelector(".prev");
  const next = carousel.querySelector(".next");
  let activeIndex = 0;

  function setActive(nextIndex) {
    activeIndex = (nextIndex + cards.length) % cards.length;
    cards.forEach((card, index) => {
      card.classList.toggle("is-active", index === activeIndex);
      card.style.transform = index < activeIndex ? "translateX(-102%)" : "";
    });
  }

  prev.addEventListener("click", () => setActive(activeIndex - 1));
  next.addEventListener("click", () => setActive(activeIndex + 1));
  window.setInterval(() => setActive(activeIndex + 1), 5200);
}
