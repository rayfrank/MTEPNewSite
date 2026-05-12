const root = document.documentElement;
const scenes = [...document.querySelectorAll("[data-scene]")];
const labels = [...document.querySelectorAll("[data-scene-label]")];
const carousel = document.querySelector("[data-carousel]");
let lastScrollY = window.scrollY;
let targetVelocity = 0;
let currentVelocity = 0;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function smoothstep(value) {
  const x = clamp(value, 0, 1);
  return x * x * (3 - 2 * x);
}

document.addEventListener("pointermove", (event) => {
  root.style.setProperty("--cursor-x", `${event.clientX}px`);
  root.style.setProperty("--cursor-y", `${event.clientY}px`);
});

function setActiveScene(index, progress) {
  const journey = scenes.length > 1 ? (index + progress) / (scenes.length - 1) : 0;
  const heroZoom = index === 0 ? smoothstep((progress - 0.42) / 0.42) : 1;
  const heroFade = index === 0 ? clamp(1 - Math.max(0, heroZoom - 0.84) / 0.16, 0, 1) : 0;

  root.style.setProperty("--scene", index);
  root.style.setProperty("--scene-progress", progress.toFixed(3));
  root.style.setProperty("--scene-float", (index + progress - 0.5).toFixed(3));
  root.style.setProperty("--journey", clamp(journey, 0, 1).toFixed(3));
  root.style.setProperty("--hero-zoom", heroZoom.toFixed(3));
  root.style.setProperty("--hero-fade", heroFade.toFixed(3));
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
  const scrollDelta = window.scrollY - lastScrollY;
  lastScrollY = window.scrollY;
  targetVelocity = clamp(scrollDelta / 90, -1, 1);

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

function animateVelocity() {
  currentVelocity += (targetVelocity - currentVelocity) * 0.12;
  targetVelocity *= 0.86;
  root.style.setProperty("--scroll-velocity", currentVelocity.toFixed(3));
  window.requestAnimationFrame(animateVelocity);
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
animateVelocity();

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

const products = [...document.querySelectorAll("[data-product]")];
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const cartDrawer = document.querySelector("[data-cart-drawer]");
const cartBackdrop = document.querySelector("[data-cart-backdrop]");
const cartOpenButtons = [...document.querySelectorAll("[data-cart-open]")];
const cartCloseButtons = [...document.querySelectorAll("[data-cart-close]")];
const cartItems = document.querySelector("[data-cart-items]");
const cartCount = document.querySelector("[data-cart-count]");
const cartSubtotal = document.querySelector("[data-cart-subtotal]");
const checkoutForm = document.querySelector("[data-checkout-form]");
const checkoutLink = document.querySelector("[data-checkout-link]");
const cartStorageKey = "mtp-cart";
let cart = loadCart();

function formatCurrency(value) {
  return `KSh ${Number(value).toLocaleString("en-KE")}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

function loadCart() {
  try {
    return JSON.parse(window.localStorage.getItem(cartStorageKey)) || {};
  } catch (error) {
    return {};
  }
}

function saveCart() {
  try {
    window.localStorage.setItem(cartStorageKey, JSON.stringify(cart));
  } catch (error) {
    return;
  }
}

function getCartItems() {
  return Object.values(cart);
}

function getProductData(product) {
  return {
    id: product.dataset.id,
    title: product.dataset.title,
    category: product.dataset.category,
    format: product.dataset.format,
    price: Number(product.dataset.price),
    quantity: 1,
  };
}

function addProductToCart(item, shouldOpenCart = true) {
  const existing = cart[item.id];

  cart[item.id] = {
    ...item,
    price: Number(item.price),
    quantity: existing ? existing.quantity + 1 : 1,
  };

  saveCart();
  renderCart();

  if (shouldOpenCart) {
    openCart();
  }
}

function openCart() {
  if (!cartDrawer || !cartBackdrop) return;
  cartBackdrop.hidden = false;
  cartDrawer.classList.add("is-open");
  cartDrawer.setAttribute("aria-hidden", "false");
  cartDrawer.inert = false;
}

function closeCart() {
  if (!cartDrawer || !cartBackdrop) return;
  cartDrawer.classList.remove("is-open");
  cartDrawer.setAttribute("aria-hidden", "true");
  cartDrawer.inert = true;
  window.setTimeout(() => {
    if (!cartDrawer.classList.contains("is-open")) {
      cartBackdrop.hidden = true;
    }
  }, 260);
}

function addToCart(product) {
  addProductToCart(getProductData(product));
}

function updateCartQuantity(id, change) {
  if (!cart[id]) return;
  cart[id].quantity += change;

  if (cart[id].quantity <= 0) {
    delete cart[id];
  }

  saveCart();
  renderCart();
}

function renderCart() {
  if (!cartItems || !cartCount || !cartSubtotal) return;

  const items = getCartItems();
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  cartCount.textContent = String(totalQuantity);
  cartSubtotal.textContent = formatCurrency(subtotal);

  if (!items.length) {
    cartItems.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
    if (checkoutLink) {
      checkoutLink.classList.remove("is-ready");
      checkoutLink.removeAttribute("target");
      checkoutLink.href = "https://www.mountainpublishers.com/contacts/";
      checkoutLink.textContent = "Send to MTP";
    }
    return;
  }

  cartItems.innerHTML = items
    .map(
      (item) => `
        <article class="cart-line">
          <div>
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.format)} / ${formatCurrency(item.price)} each</p>
          </div>
          <div class="cart-quantity" aria-label="Quantity for ${escapeHtml(item.title)}">
            <button type="button" data-cart-action="decrease" data-id="${escapeHtml(item.id)}" aria-label="Remove one ${escapeHtml(item.title)}">-</button>
            <span>${item.quantity}</span>
            <button type="button" data-cart-action="increase" data-id="${escapeHtml(item.id)}" aria-label="Add one ${escapeHtml(item.title)}">+</button>
          </div>
        </article>
      `,
    )
    .join("");
}

products.forEach((product) => {
  const button = product.querySelector("[data-add-to-cart]");

  button?.addEventListener("click", () => {
    const originalText = button.dataset.originalText || button.textContent;
    button.dataset.originalText = originalText;
    addToCart(product);
    button.textContent = "Added";
    window.setTimeout(() => {
      button.textContent = originalText;
    }, 900);
  });
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;

    filterButtons.forEach((item) => item.classList.toggle("is-active", item === button));
    products.forEach((product) => {
      const isVisible = filter === "all" || product.dataset.category === filter;
      product.classList.toggle("is-hidden", !isVisible);
    });
  });
});

cartOpenButtons.forEach((button) => button.addEventListener("click", openCart));
cartCloseButtons.forEach((button) => button.addEventListener("click", closeCart));
cartBackdrop?.addEventListener("click", closeCart);

cartItems?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cart-action]");
  if (!button) return;

  const change = button.dataset.cartAction === "increase" ? 1 : -1;
  updateCartQuantity(button.dataset.id, change);
});

checkoutForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const items = getCartItems();
  if (!items.length || !checkoutLink) return;

  const formData = new FormData(checkoutForm);
  const orderLines = items
    .map((item) => `${item.quantity} x ${item.title} (${formatCurrency(item.price * item.quantity)})`)
    .join("\n");
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const message = [
    "Hello Mountain Top Educational Publishers, I would like to place an order enquiry.",
    "",
    orderLines,
    "",
    `Subtotal: ${formatCurrency(subtotal)}`,
    `Name: ${formData.get("name")}`,
    `Contact: ${formData.get("contact")}`,
    `Delivery area: ${formData.get("area") || "Not specified"}`,
  ].join("\n");

  checkoutLink.href = `https://wa.me/254706577069?text=${encodeURIComponent(message)}`;
  checkoutLink.target = "_blank";
  checkoutLink.rel = "noopener";
  checkoutLink.textContent = "Open WhatsApp enquiry";
  checkoutLink.classList.add("is-ready");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeCart();
  }
});

renderCart();

window.mtpShop = {
  addProduct: addProductToCart,
  openCart,
  renderCart,
};
