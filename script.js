
const canvas = document.getElementById("scene");
const video = document.getElementById("webcam");
const statusText = document.getElementById("statusText");
const statusDot = document.getElementById("statusDot");
const handStatus = document.getElementById("handStatus");
const shapeName = document.getElementById("shapeName");
const tip = document.getElementById("tip");

// Ajusta a qualidade de acordo com o computador
const cores = navigator.hardwareConcurrency || 4;
const memoria = navigator.deviceMemory || 4;

const COUNT = (cores <= 2 || memoria <= 2)
  ? 1600
  : (cores <= 4 || memoria <= 4)
    ? 2400
    : 3400;

const CAMERA_WIDTH = 320;
const CAMERA_HEIGHT = 240;
const MAX_PIXEL_RATIO = 1.25;
const FRAME_INTERVAL = 1000 / 30;

let scene, camera, renderer, cloud, geometry;
let positions = [];
let targets = [];

let currentShape = 0;
let spread = 0;
let targetRotationY = 0;
let targetRotationX = 0;
let lastPinch = 0;
let cameraController = null;
let handsController = null;
let lastFrame = 0;
let cameraStarted = false;

const shapes = [
  { name: "Esfera de partículas", color: 0x8beaff, make: spherePoints },
  { name: "Floco de neve", color: 0xb9f5ff, make: snowflakePoints },
  { name: "Árvore de Natal", color: 0x48ffc0, make: treePoints },
  { name: "Presente mágico", color: 0xff5d83, make: giftPoints },
  { name: "Coração luminoso", color: 0xff83bd, make: heartPoints },
  { name: "Espiral cósmica", color: 0x9e9aff, make: spiralPoints }
];

initThree();
animate();

document.getElementById("nextShape").addEventListener("click", nextShape);
document.getElementById("startCamera").addEventListener("click", startCamera);

function initThree() {
  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );

  camera.position.z = 9;

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    powerPreference: "low-power"
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
  );

  renderer.setSize(window.innerWidth, window.innerHeight);

  geometry = new THREE.BufferGeometry();

  positions = new Float32Array(COUNT * 3);
  targets = shapes[0].make(COUNT);

  positions.set(targets);

  const positionAttribute = new THREE.BufferAttribute(positions, 3);
  positionAttribute.setUsage(THREE.DynamicDrawUsage);

  geometry.setAttribute("position", positionAttribute);

  const material = new THREE.PointsMaterial({
    color: shapes[0].color,
    size: 0.04,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true
  });

  cloud = new THREE.Points(geometry, material);
  scene.add(cloud);

  window.addEventListener("resize", onResize);
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
}

function nextShape() {
  currentShape = (currentShape + 1) % shapes.length;

  targets = shapes[currentShape].make(COUNT);

  cloud.material.color.setHex(shapes[currentShape].color);

  shapeName.textContent = shapes[currentShape].name;
}

function animate(now = 0) {
  requestAnimationFrame(animate);

  // Limita o processamento gráfico a aproximadamente 30 FPS
  if (now - lastFrame < FRAME_INTERVAL) return;

  lastFrame = now;

  const p = geometry.attributes.position.array;
  const time = performance.now() * 0.001;
  const expand = 1 + spread * 1.9;

  for (let i = 0; i < COUNT; i++) {
    const k = i * 3;

    const wobble = Math.sin(time * 1.6 + i * 0.07) * 0.008;

    const tx = targets[k] * expand;
    const ty = targets[k + 1] * expand;
    const tz = targets[k + 2] * expand;

    p[k] += (tx + wobble - p[k]) * 0.09;
    p[k + 1] += (ty - p[k + 1]) * 0.09;
    p[k + 2] += (tz - p[k + 2]) * 0.09;
  }

  geometry.attributes.position.needsUpdate = true;

  cloud.rotation.y += (targetRotationY - cloud.rotation.y) * 0.045;
  cloud.rotation.x += (targetRotationX - cloud.rotation.x) * 0.045;

  cloud.rotation.y += 0.0015;

  renderer.render(scene, camera);
}

// ESFERA
function spherePoints(n) {
  const a = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = Math.PI * (3 - Math.sqrt(5)) * i;

    a[i * 3] = Math.cos(t) * r * 1.75;
    a[i * 3 + 1] = y * 1.75;
    a[i * 3 + 2] = Math.sin(t) * r * 1.75;
  }

  return a;
}

// FLOCO DE NEVE
function snowflakePoints(n) {
  const a = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const arm = i % 6;
    const u = Math.random() * 2.2;
    const branch = Math.random();

    let ang = arm * Math.PI / 3;

    if (branch < 0.35) {
      ang += (Math.random() > 0.5 ? 1 : -1) *
        Math.PI / 3 * (u / 2.2);
    }

    const r = branch < 0.35 ? u * 0.72 : u;

    a[i * 3] = Math.cos(ang) * r;
    a[i * 3 + 1] = Math.sin(ang) * r;
    a[i * 3 + 2] = (Math.random() - 0.5) * 0.18;
  }

  return a;
}

// ÁRVORE DE NATAL
function treePoints(n) {
  const a = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const y = Math.random() * 3.7 - 1.8;
    const maxR = 1.85 - (y + 1.8) * 0.46;
    const r = Math.sqrt(Math.random()) * Math.max(0.08, maxR);
    const t = Math.random() * Math.PI * 2;

    a[i * 3] = Math.cos(t) * r;
    a[i * 3 + 1] = y;
    a[i * 3 + 2] = Math.sin(t) * r;
  }

  return a;
}

// PRESENTE
function giftPoints(n) {
  const a = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    let x = (Math.random() - 0.5) * 2.8;
    let y = (Math.random() - 0.5) * 2.3;
    let z = (Math.random() - 0.5) * 2.1;

    const face = Math.floor(Math.random() * 6);

    if (face === 0) x = 1.4;
    if (face === 1) x = -1.4;
    if (face === 2) y = 1.15;
    if (face === 3) y = -1.15;
    if (face === 4) z = 1.05;
    if (face === 5) z = -1.05;

    if (i % 5 === 0) {
      x = (Math.random() - 0.5) * 0.32;
      z = (Math.random() - 0.5) * 2.1;
    }

    if (i % 7 === 0) {
      y = (Math.random() - 0.5) * 0.3;
      x = (Math.random() - 0.5) * 2.8;
    }

    a[i * 3] = x;
    a[i * 3 + 1] = y;
    a[i * 3 + 2] = z;
  }

  return a;
}

// CORAÇÃO
function heartPoints(n) {
  const a = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const t = Math.random() * Math.PI * 2;
    const s = Math.sqrt(Math.random());

    const x = 16 * Math.pow(Math.sin(t), 3) / 10;

    const y = (
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t)
    ) / 10;

    a[i * 3] = x * s;
    a[i * 3 + 1] = y * s;
    a[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
  }

  return a;
}

// ESPIRAL
function spiralPoints(n) {
  const a = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 14;
    const r = 0.12 + (i / n) * 2.1;

    a[i * 3] = Math.cos(t) * r;
    a[i * 3 + 1] = (i / n - 0.5) * 2.6;
    a[i * 3 + 2] = Math.sin(t) * r;
  }

  return a;
}

// CÂMERA E RECONHECIMENTO DE MÃOS
async function startCamera() {
  if (cameraStarted) return;

  if (!window.Hands || !window.Camera) {
    tip.textContent =
      "Não foi possível carregar o reconhecimento de mãos. Verifique sua internet.";

    return;
  }

  try {
    tip.textContent = "Solicitando acesso à câmera...";

    handsController = new Hands({
      locateFile: file =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    handsController.setOptions({
      maxNumHands: 1,
      modelComplexity: 0,
      minDetectionConfidence: 0.65,
      minTrackingConfidence: 0.6
    });

    handsController.onResults(onHandResults);

    cameraController = new Camera(video, {
      onFrame: async () => {
        if (handsController) {
          await handsController.send({ image: video });
        }
      },
      width: CAMERA_WIDTH,
      height: CAMERA_HEIGHT
    });

    await cameraController.start();

    cameraStarted = true;

    statusText.textContent = "Câmera ativa";
    statusDot.classList.add("live");

    tip.textContent =
      "Câmera ativa! Mostre uma mão para começar.";

  } catch (err) {
    console.error(err);

    tip.textContent =
      "Não foi possível abrir a câmera. Permita o acesso no navegador e utilize HTTPS ou localhost.";
  }
}

// INTERPRETAÇÃO DOS GESTOS
function onHandResults(results) {
  if (
    !results.multiHandLandmarks ||
    !results.multiHandLandmarks.length
  ) {
    handStatus.textContent = "Aguardando mão...";
    spread += (0 - spread) * 0.08;
    return;
  }

  const lm = results.multiHandLandmarks[0];

  handStatus.textContent = "Mão detectada";

  const palm = lm[9];

  const handX = (0.5 - palm.x) * 2;
  const handY = (0.5 - palm.y) * 2;

  targetRotationY = handX * 1.1;
  targetRotationX = handY * 0.75;

  const tips = [8, 12, 16, 20];
  const bases = [6, 10, 14, 18];

  let open = 0;

  tips.forEach((id, i) => {
    if (lm[id].y < lm[bases[i]].y) {
      open++;
    }
  });

  const isOpen = open >= 3;

  spread += ((isOpen ? 0.75 : 0) - spread) * 0.2;

  const thumb = lm[4];
  const index = lm[8];

  const pinchDistance = Math.hypot(
    thumb.x - index.x,
    thumb.y - index.y
  );

  const now = Date.now();

  if (pinchDistance < 0.045 && now - lastPinch > 1300) {
    nextShape();
    lastPinch = now;
  }
}
