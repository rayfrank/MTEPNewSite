const host = document.querySelector("[data-virtual-market]");
const status = document.querySelector("[data-virtual-status]");
const prevButton = document.querySelector("[data-virtual-prev]");
const nextButton = document.querySelector("[data-virtual-next]");
const addButton = document.querySelector("[data-virtual-add]");
const titleOutput = document.querySelector("[data-virtual-title]");
const categoryOutput = document.querySelector("[data-virtual-category]");

const displays = [
  {
    id: "english-literacy-activities",
    title: "English Literacy Activities",
    category: "Course book",
    format: "Print",
    price: 650,
    color: 0xee1c25,
    aisle: 0,
  },
  {
    id: "environmental-activities",
    title: "Environmental Activities",
    category: "Course book",
    format: "Print",
    price: 580,
    color: 0x277757,
    aisle: 0,
  },
  {
    id: "story-readers-pack",
    title: "Story Readers Pack",
    category: "Readers",
    format: "Print",
    price: 1450,
    color: 0x242630,
    aisle: 1,
  },
  {
    id: "teacher-support-guide",
    title: "Teacher Support Guide",
    category: "Teacher support",
    format: "Print",
    price: 900,
    color: 0xfff7ea,
    aisle: 2,
  },
  {
    id: "mtp-ebook-bundle",
    title: "MTP eBook Bundle",
    category: "Digital",
    format: "Digital",
    price: 1200,
    color: 0x285aac,
    aisle: 3,
  },
];

let activeIndex = 0;
let selectDisplay = () => {};

function activeDisplay() {
  return displays[activeIndex];
}

function updateSelectedDisplay() {
  const display = activeDisplay();

  if (titleOutput) titleOutput.textContent = display.title;
  if (categoryOutput) categoryOutput.textContent = `Aisle ${display.aisle + 1} / ${display.category}`;
  selectDisplay(display);
}

function moveSelection(direction) {
  activeIndex = (activeIndex + direction + displays.length) % displays.length;
  updateSelectedDisplay();
}

function addSelectedDisplay() {
  const display = activeDisplay();
  window.mtpShop?.addProduct({ ...display, quantity: 1 });
}

prevButton?.addEventListener("click", () => moveSelection(-1));
nextButton?.addEventListener("click", () => moveSelection(1));
addButton?.addEventListener("click", addSelectedDisplay);

function buildFallbackMarket() {
  if (!host) return;

  host.classList.remove("is-loading");
  host.classList.add("is-fallback");
  host.innerHTML = `
    <div class="fallback-market" aria-hidden="true">
      <span></span>
      <span></span>
      <span></span>
      <span></span>
      <span></span>
    </div>
  `;
  selectDisplay = () => {};
  updateSelectedDisplay();
}

async function bootThreeMarket() {
  if (!host) return;

  let THREE;
  try {
    THREE = await import("https://unpkg.com/three@0.165.0/build/three.module.js");
  } catch (error) {
    if (status) {
      status.textContent = "3D view unavailable. Shelf preview is active.";
    }
    buildFallbackMarket();
    return;
  }

  host.innerHTML = "";
  host.classList.remove("is-loading");

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x050505, 12, 46);

  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
  camera.position.set(0, 3.2, 10);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-label", "Interactive 3D virtual supermarket for books");
  host.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xfff7ea, 0x180606, 1.65));

  const keyLight = new THREE.PointLight(0xee1c25, 64, 38);
  keyLight.position.set(-4, 7, 5);
  scene.add(keyLight);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 48),
    new THREE.MeshStandardMaterial({
      color: 0x120807,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -10;
  scene.add(floor);

  const aisleGroup = new THREE.Group();
  scene.add(aisleGroup);

  const shelfMaterial = new THREE.MeshStandardMaterial({
    color: 0x2b1010,
    roughness: 0.55,
    metalness: 0.16,
  });
  const shelfAccent = new THREE.MeshStandardMaterial({
    color: 0xfff7ea,
    roughness: 0.44,
    metalness: 0.2,
  });

  function addShelf(x, z) {
    const shelf = new THREE.Group();

    for (let level = 0; level < 3; level += 1) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 6.2), shelfAccent);
      deck.position.set(x, 0.65 + level * 1.35, z);
      shelf.add(deck);
    }

    const side = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.2, 6.5), shelfMaterial);
    side.position.set(x, 2.05, z);
    shelf.add(side);
    aisleGroup.add(shelf);
  }

  for (let z = 0; z > -28; z -= 7) {
    addShelf(-4.4, z);
    addShelf(4.4, z);
  }

  const displayMeshes = [];
  const bookGeometry = new THREE.BoxGeometry(0.52, 1.85, 0.18);

  displays.forEach((display, index) => {
    const displayGroup = new THREE.Group();
    const row = display.aisle;
    const x = index % 2 === 0 ? -3.85 : 3.85;
    const z = -row * 7 - 1.8;
    const y = 2.25;

    for (let copy = 0; copy < 7; copy += 1) {
      const material = new THREE.MeshStandardMaterial({
        color: copy === 3 ? display.color : new THREE.Color(display.color).multiplyScalar(0.72 + copy * 0.05),
        roughness: 0.48,
        metalness: 0.06,
      });
      const book = new THREE.Mesh(bookGeometry, material);
      book.position.set((copy - 3) * 0.22, 0, copy * 0.015);
      book.rotation.y = x < 0 ? -0.1 : 0.1;
      book.userData.display = display;
      displayGroup.add(book);
      displayMeshes.push(book);
    }

    const sign = makeTextSprite(THREE, display.category, display.title);
    sign.position.set(0, 1.55, 0.08);
    displayGroup.add(sign);

    displayGroup.position.set(x, y, z);
    displayGroup.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    displayGroup.userData.display = display;
    aisleGroup.add(displayGroup);
  });

  const checkout = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 1.3, 1.2),
    new THREE.MeshStandardMaterial({ color: 0xee1c25, roughness: 0.38, metalness: 0.18 }),
  );
  checkout.position.set(0, 0.65, 3.2);
  aisleGroup.add(checkout);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let targetCameraZ = 0;
  let pointerLean = 0;
  const selectedRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.035, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0xfff7ea }),
  );
  selectedRing.rotation.x = Math.PI / 2;
  scene.add(selectedRing);

  selectDisplay = (display) => {
    targetCameraZ = -display.aisle * 7;
    const mesh = displayMeshes.find((item) => item.userData.display.id === display.id);
    if (mesh) {
      mesh.getWorldPosition(selectedRing.position);
      selectedRing.position.y -= 1.02;
    }
  };

  host.addEventListener("pointermove", (event) => {
    const rect = host.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    pointerLean = pointer.x;
  });

  host.addEventListener("click", (event) => {
    const rect = host.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hit = raycaster.intersectObjects(displayMeshes, false)[0];
    if (!hit?.object?.userData?.display) return;

    activeIndex = displays.findIndex((display) => display.id === hit.object.userData.display.id);
    updateSelectedDisplay();
    addSelectedDisplay();
  });

  function resize() {
    const width = host.clientWidth || 1;
    const height = host.clientHeight || 1;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  window.addEventListener("resize", resize);
  resize();
  updateSelectedDisplay();

  function animate(time = 0) {
    camera.position.z += (targetCameraZ + 8 - camera.position.z) * 0.045;
    camera.position.x += (pointerLean * 1.25 - camera.position.x) * 0.035;
    camera.lookAt(0, 1.7, camera.position.z - 8);
    selectedRing.rotation.z = time * 0.002;
    aisleGroup.position.y = Math.sin(time * 0.001) * 0.05;
    renderer.render(scene, camera);
    window.requestAnimationFrame(animate);
  }

  animate();
}

function makeTextSprite(THREE, category, title) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext("2d");

  context.fillStyle = "rgba(5, 5, 5, 0.82)";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "rgba(255, 247, 234, 0.5)";
  context.lineWidth = 6;
  context.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  context.fillStyle = "#ee1c25";
  context.font = "bold 34px Arial";
  context.fillText(category.toUpperCase(), 30, 72);
  context.fillStyle = "#fff7ea";
  context.font = "bold 44px Arial";
  wrapText(context, title.toUpperCase(), 30, 136, 450, 46);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.9, 0.95, 1);
  return sprite;
}

function wrapText(context, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let currentY = y;

  words.forEach((word) => {
    const nextLine = `${line}${word} `;
    if (context.measureText(nextLine).width > maxWidth && line) {
      context.fillText(line, x, currentY);
      line = `${word} `;
      currentY += lineHeight;
      return;
    }

    line = nextLine;
  });

  context.fillText(line, x, currentY);
}

bootThreeMarket();
