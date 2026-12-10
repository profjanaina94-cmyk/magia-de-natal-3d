
"use strict";

// ============================================
// GESTOS 3D — NATAL INTERATIVO
// Versão responsiva para computador e celular
// ============================================

// ELEMENTOS HTML
const canvas = document.getElementById("scene");
const video = document.getElementById("webcam");
const statusText = document.getElementById("statusText");
const statusDot = document.getElementById("statusDot");
const handStatus = document.getElementById("handStatus");
const shapeName = document.getElementById("shapeName");
const tip = document.getElementById("tip");

// VERIFICAÇÃO DOS ELEMENTOS
if (!canvas || !video || !statusText || !statusDot ||
    !handStatus || !shapeName || !tip) {
  console.error("Um ou mais elementos HTML não foram encontrados.");
  throw new Error("Verifique os IDs dos elementos no index.html.");
}

// DETECÇÃO DO APARELHO
const IS_MOBILE =
  window.matchMedia("(max-width: 700px)").matches ||
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

// QUANTIDADE DE PARTÍCULAS
const COUNT = IS_MOBILE ? 2200 : 5200;

// VARIÁVEIS DO THREE.JS
let scene = null;
let camera = null;
let renderer = null;
let cloud = null;
let geometry = null;
let animationId = null;
let threeReady = false;

// PARTÍCULAS
let positions = [];
let targets = [];

// CONTROLE DAS FORMAS
let currentShape = 0;
let spread = 0;

// ROTAÇÃO
let targetRotationY = 0;
let targetRotationX = 0;

// CÂMERA
let cameraStream = null;
let handsController = null;
let cameraFrameId = null;
let processingFrame = false;
let lastPinch = 0;

// TOQUE E MOUSE
let pointerDown = false;
let lastPointerX = 0;
let lastPointerY = 0;

// ============================================
// FORMAS DO PROJETO
// ============================================

const shapes = [
  {
    name: "Esfera de partículas",
    color: 0x8beaff,
    make: spherePoints
  },
  {
    name: "Floco de neve",
    color: 0xb9f5ff,
    make: snowflakePoints
  },
  {
    name: "Árvore de Natal",
    color: 0x48ffc0,
    make: treePoints
  },
  {
    name: "Presente mágico",
    color: 0xff5d83,
    make: giftPoints
  },
  {
    name: "Coração luminoso",
    color: 0xff83bd,
    make: heartPoints
  },
  {
    name: "Espiral cósmica",
    color: 0x9e9aff,
    make: spiralPoints
  },
  {
    name: "SENAC RORAIMA",
    color: 0xff8a00,
    make: senacPoints
  },
  {
    name: "Rena de Natal",
    color: 0xffb347,
    make: renaPoints
  },
  {
    name: "ECOLUZ",
    color: 0x39ff72,
    make: ecoluzPoints
  }
];

// ============================================
// INICIALIZAÇÃO SEGURA
// ============================================

const nextShapeButton = document.getElementById("nextShape");
const startCameraButton = document.getElementById("startCamera");

if (nextShapeButton) {
  nextShapeButton.addEventListener("click", nextShape);
}

if (startCameraButton) {
  startCameraButton.addEventListener("click", startCamera);
}

// Verifica o carregamento do Three.js
function startProject() {
  try {
    if (!window.THREE) {
      throw new Error("Three.js não foi carregado.");
    }

    initThree();

    if (!renderer || !cloud || !geometry) {
      throw new Error("Não foi possível criar o cenário 3D.");
    }

    threeReady = true;

    shapeName.textContent = shapes[0].name;
    statusText.textContent = "Câmera desligada";
    tip.textContent =
      "Permita o acesso à câmera para controlar as partículas com as mãos.";

    animate();

    console.log("Gestos 3D iniciado com sucesso.");

  } catch (error) {
    console.error("Erro ao iniciar o projeto:", error);

    threeReady = false;

    statusText.textContent = "Erro ao iniciar 3D";
    tip.textContent =
      "Não foi possível iniciar as partículas. Verifique o suporte gráfico do navegador.";
  }
}

// ============================================
// THREE.JS
// ============================================

function initThree() {
  const THREE = window.THREE;

  scene = new THREE.Scene();

  const width = Math.max(window.innerWidth, 1);
  const height = Math.max(window.innerHeight, 1);

  camera = new THREE.PerspectiveCamera(
    55,
    width / height,
    0.1,
    100
  );

  camera.position.z = 9;

  // Renderizador com configuração mais leve no celular
  renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: !IS_MOBILE,
    alpha: true,
    powerPreference: "low-power",
    failIfMajorPerformanceCaveat: false
  });

  renderer.setPixelRatio(
    Math.min(
      window.devicePixelRatio || 1,
      IS_MOBILE ? 1.25 : 1.75
    )
  );

  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);

  // GEOMETRIA
  geometry = new THREE.BufferGeometry();

  positions = new Float32Array(COUNT * 3);
  targets = shapes[0].make(COUNT);

  positions.set(targets);

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(positions, 3)
  );

  // MATERIAL DAS PARTÍCULAS
  const material = new THREE.PointsMaterial({
    color: shapes[0].color,
    size: IS_MOBILE ? 0.045 : 0.035,
    transparent: true,
    opacity: 0.98,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true
  });

  // NUVEM DE PARTÍCULAS
  cloud = new THREE.Points(geometry, material);

  if (IS_MOBILE) {
    cloud.position.y = -0.45;
    cloud.scale.setScalar(0.9);
  }

  scene.add(cloud);

  // REDIMENSIONAMENTO
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", () => {
    setTimeout(onResize, 300);
  });

  // CONTEXTO WEBGL
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    console.error("O contexto gráfico foi perdido.");
    tip.textContent =
      "O navegador interrompeu a renderização 3D. Atualize a página.";
  });

  canvas.addEventListener("webglcontextrestored", () => {
    console.log("Contexto gráfico restaurado.");
  });

  // CONTROLES DE TOQUE E MOUSE
  canvas.style.touchAction = "none";

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);

  ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => {
    canvas.addEventListener(type, () => {
      pointerDown = false;
    });
  });
}

// ============================================
// CONTROLE DE TOQUE E MOUSE
// ============================================

function onPointerDown(event) {
  pointerDown = true;

  lastPointerX = event.clientX;
  lastPointerY = event.clientY;

  if (canvas.setPointerCapture) {
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (error) {
      console.warn("Captura do toque indisponível.");
    }
  }
}

function onPointerMove(event) {
  if (!pointerDown || !threeReady) return;

  const dx = event.clientX - lastPointerX;
  const dy = event.clientY - lastPointerY;

  targetRotationY += dx * 0.008;
  targetRotationX += dy * 0.006;

  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
}

// ============================================
// REDIMENSIONAMENTO DA TELA
// ============================================

function onResize() {
  if (!renderer || !camera) return;

  const width = Math.max(window.innerWidth, 1);
  const height = Math.max(window.innerHeight, 1);

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(
    Math.min(
      window.devicePixelRatio || 1,
      width <= 700 ? 1.25 : 1.75
    )
  );

  renderer.setSize(width, height, false);
}

// ============================================
// PRÓXIMA FORMA
// ============================================

function nextShape() {
  if (!threeReady || !cloud || !geometry) return;

  currentShape = (currentShape + 1) % shapes.length;

  try {
    targets = shapes[currentShape].make(COUNT);

    cloud.material.color.setHex(shapes[currentShape].color);

    shapeName.textContent = shapes[currentShape].name;

    geometry.attributes.position.needsUpdate = true;

  } catch (error) {
    console.error("Erro ao mudar de forma:", error);
    tip.textContent = "Não foi possível carregar esta forma.";
  }
}

// ============================================
// ANIMAÇÃO DAS PARTÍCULAS
// ============================================

function animate() {
  if (!threeReady || !renderer || !scene || !camera || !cloud || !geometry) {
    return;
  }

  animationId = requestAnimationFrame(animate);

  const p = geometry.attributes.position.array;
  const time = performance.now() * 0.001;

  const expand = 1 + spread * 1.9;

  for (let i = 0; i < COUNT; i++) {
    const k = i * 3;

    const wobble = Math.sin(time * 1.6 + i * 0.07) * 0.018;
    const glow = 1 + Math.sin(time * 3 + i * 0.1) * 0.025;

    const tx = targets[k] * expand * glow;
    const ty = targets[k + 1] * expand * glow;
    const tz = targets[k + 2] * expand;

    p[k] += (tx + wobble - p[k]) * 0.075;
    p[k + 1] += (ty + wobble - p[k + 1]) * 0.075;
    p[k + 2] += (tz - p[k + 2]) * 0.075;
  }

  geometry.attributes.position.needsUpdate = true;

  cloud.rotation.y +=
    (targetRotationY - cloud.rotation.y) * 0.045;

  cloud.rotation.x +=
    (targetRotationX - cloud.rotation.x) * 0.045;

  cloud.rotation.y += 0.0015;

  renderer.render(scene, camera);
}

// ============================================
// 1. ESFERA
// ============================================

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

// ============================================
// 2. FLOCO DE NEVE
// ============================================

function snowflakePoints(n) {
  const a = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const arm = i % 6;
    const u = Math.random() * 2.2;
    const branch = Math.random();

    let ang = arm * Math.PI / 3;

    if (branch < 0.35) {
      ang +=
        (Math.random() > 0.5 ? 1 : -1) *
        Math.PI / 3 * (u / 2.2);
    }

    const r = branch < 0.35 ? u * 0.72 : u;

    a[i * 3] = Math.cos(ang) * r;
    a[i * 3 + 1] = Math.sin(ang) * r;
    a[i * 3 + 2] = (Math.random() - 0.5) * 0.18;
  }

  return a;
}

// ============================================
// 3. ÁRVORE DE NATAL
// ============================================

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

// ============================================
// 4. PRESENTE MÁGICO
// ============================================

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

// ============================================
// 5. CORAÇÃO LUMINOSO
// ============================================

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

// ============================================
// 6. ESPIRAL CÓSMICA
// ============================================

function spiralPoints(n) {
  const a = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 14;
    const r = 0.12 + i / n * 2.1;

    a[i * 3] = Math.cos(t) * r;
    a[i * 3 + 1] = (i / n - 0.5) * 2.6;
    a[i * 3 + 2] = Math.sin(t) * r;
  }

  return a;
}

// ============================================
// 7. SENAC RORAIMA
// ============================================

function senacPoints(n) {
  const c = document.createElement("canvas");
  c.width = 1000;
  c.height = 400;

  const ctx = c.getContext("2d");

  if (!ctx) {
    throw new Error("Não foi possível criar o texto SENAC.");
  }

  ctx.fillStyle = "white";
  ctx.font = "bold 105px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillText("SENAC", 500, 150);

  ctx.font = "bold 75px Arial";
  ctx.fillText("RORAIMA", 500, 270);

  const data = ctx.getImageData(0, 0, 1000, 400).data;
  const pixels = [];

  for (let y = 0; y < 400; y += 2) {
    for (let x = 0; x < 1000; x += 2) {
      if (data[(y * 1000 + x) * 4 + 3] > 100) {
        pixels.push({ x, y });
      }
    }
  }

  const a = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const pixel = pixels[Math.floor(Math.random() * pixels.length)];

    a[i * 3] = (pixel.x - 500) / 120;
    a[i * 3 + 1] = (200 - pixel.y) / 120;
    a[i * 3 + 2] = (Math.random() - 0.5) * 0.25;
  }

  return a;
}

// ============================================
// 8. RENA DE CORPO INTEIRO — VISTA LATERAL
// ============================================

function renaPoints(n) {
  const c = document.createElement("canvas");
  c.width = 1000;
  c.height = 500;

  const ctx = c.getContext("2d");

  if (!ctx) {
    throw new Error("Não foi possível criar a rena.");
  }

  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Corpo
  ctx.beginPath();
  ctx.ellipse(445, 270, 165, 72, -0.04, 0, Math.PI * 2);
  ctx.fill();

  // Quadril e peito
  ctx.beginPath();
  ctx.ellipse(325, 270, 65, 68, 0, 0, Math.PI * 2);
  ctx.ellipse(555, 275, 65, 67, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pescoço
  ctx.beginPath();
  ctx.moveTo(550, 235);
  ctx.quadraticCurveTo(610, 190, 650, 135);
  ctx.quadraticCurveTo(680, 115, 710, 145);
  ctx.lineTo(675, 265);
  ctx.quadraticCurveTo(620, 295, 570, 300);
  ctx.closePath();
  ctx.fill();

  // Cabeça
  ctx.beginPath();
  ctx.ellipse(700, 130, 58, 43, -0.18, 0, Math.PI * 2);
  ctx.fill();

  // Focinho
  ctx.beginPath();
  ctx.moveTo(735, 135);
  ctx.quadraticCurveTo(780, 135, 805, 160);
  ctx.quadraticCurveTo(780, 180, 745, 165);
  ctx.closePath();
  ctx.fill();

  // Orelha
  ctx.beginPath();
  ctx.ellipse(655, 92, 13, 31, -0.8, 0, Math.PI * 2);
  ctx.fill();

  // Cauda
  ctx.beginPath();
  ctx.moveTo(290, 255);
  ctx.quadraticCurveTo(260, 225, 235, 238);
  ctx.quadraticCurveTo(245, 265, 290, 278);
  ctx.fill();

  // Galhadas
  ctx.lineWidth = 12;
  ctx.beginPath();

  ctx.moveTo(675, 100);
  ctx.quadraticCurveTo(660, 70, 645, 38);
  ctx.moveTo(660, 70);
  ctx.lineTo(625, 60);
  ctx.moveTo(653, 55);
  ctx.lineTo(665, 25);
  ctx.moveTo(645, 38);
  ctx.lineTo(620, 18);

  ctx.moveTo(710, 98);
  ctx.quadraticCurveTo(730, 65, 745, 30);
  ctx.moveTo(730, 65);
  ctx.lineTo(765, 55);
  ctx.moveTo(738, 45);
  ctx.lineTo(730, 12);
  ctx.moveTo(745, 30);
  ctx.lineTo(775, 15);

  ctx.stroke();

  // Patas
  ctx.lineWidth = 17;
  ctx.beginPath();

  ctx.moveTo(335, 315);
  ctx.lineTo(320, 375);
  ctx.lineTo(305, 445);

  ctx.moveTo(390, 320);
  ctx.lineTo(410, 375);
  ctx.lineTo(405, 445);

  ctx.moveTo(535, 315);
  ctx.lineTo(525, 380);
  ctx.lineTo(520, 445);

  ctx.moveTo(580, 300);
  ctx.lineTo(605, 375);
  ctx.lineTo(615, 445);

  ctx.stroke();

  // Cascos
  ctx.lineWidth = 19;
  ctx.beginPath();

  ctx.moveTo(292, 450);
  ctx.lineTo(316, 450);

  ctx.moveTo(395, 450);
  ctx.lineTo(420, 450);

  ctx.moveTo(510, 450);
  ctx.lineTo(535, 450);

  ctx.moveTo(605, 450);
  ctx.lineTo(630, 450);

  ctx.stroke();

  // Olho
  ctx.beginPath();
  ctx.arc(710, 125, 5, 0, Math.PI * 2);
  ctx.fill();

  const data = ctx.getImageData(0, 0, 1000, 500).data;
  const pixels = [];

  for (let y = 0; y < 500; y += 2) {
    for (let x = 0; x < 1000; x += 2) {
      if (data[(y * 1000 + x) * 4 + 3] > 100) {
        pixels.push({ x, y });
      }
    }
  }

  const a = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const pixel = pixels[Math.floor(Math.random() * pixels.length)];

    a[i * 3] = (pixel.x - 500) / 125;
    a[i * 3 + 1] = (250 - pixel.y) / 125;
    a[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
  }

  return a;
}

// ============================================
// 9. ECOLUZ — PARTÍCULAS VERDES
// ============================================

function ecoluzPoints(n) {
  const c = document.createElement("canvas");
  c.width = 1200;
  c.height = 400;

  const ctx = c.getContext("2d");

  if (!ctx) {
    throw new Error("Não foi possível criar o texto ECOLUZ.");
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 175px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillText("ECOLUZ", 600, 200);

  const data = ctx.getImageData(0, 0, 1200, 400).data;
  const pixels = [];

  for (let y = 0; y < 400; y += 2) {
    for (let x = 0; x < 1200; x += 2) {
      if (data[(y * 1200 + x) * 4 + 3] > 100) {
        pixels.push({ x, y });
      }
    }
  }

  const a = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const pixel = pixels[Math.floor(Math.random() * pixels.length)];

    a[i * 3] = (pixel.x - 600) / 115;
    a[i * 3 + 1] = (200 - pixel.y) / 115;
    a[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
  }

  return a;
}

// ============================================
// CÂMERA E RECONHECIMENTO DE GESTOS
// ============================================

async function startCamera() {
  if (cameraStream) {
    tip.textContent =
      "A câmera já está ativa. Mostre uma mão diante dela.";
    return;
  }

  if (!window.Hands) {
    tip.textContent =
      "O reconhecimento de mãos não carregou. Verifique sua conexão com a internet.";
    return;
  }

  if (!navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia) {
    tip.textContent =
      "A câmera precisa de uma conexão HTTPS e de um navegador compatível.";
    return;
  }

  try {
    tip.textContent = "Solicitando acesso à câmera...";

    const hands = new window.Hands({
      locateFile: file =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    handsController = hands;

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 0,
      minDetectionConfidence: 0.65,
      minTrackingConfidence: 0.6
    });

    hands.onResults(onHandResults);

    // Solicita a câmera frontal
    cameraStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: "user",
        width: { ideal: 480 },
        height: { ideal: 360 },
        frameRate: { ideal: 24, max: 30 }
      }
    });

    video.srcObject = cameraStream;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("autoplay", "");

    await video.play();

    statusText.textContent = "Câmera ativa";
    statusDot.classList.add("live");

    tip.textContent =
      "Câmera ativa! Mostre uma mão e mova-a diante da tela.";

    handStatus.textContent = "Aguardando mão...";

    processingFrame = false;

    processCameraFrames();

  } catch (error) {
    console.error("Erro ao ativar a câmera:", error);

    stopCamera();

    statusText.textContent = "Câmera desligada";
    statusDot.classList.remove("live");

    if (error.name === "NotAllowedError" ||
        error.name === "PermissionDeniedError") {
      tip.textContent =
        "Permita o acesso à câmera nas configurações do navegador e tente novamente.";

    } else if (error.name === "NotFoundError") {
      tip.textContent =
        "Não foi encontrada uma câmera disponível neste aparelho.";

    } else if (error.name === "NotReadableError") {
      tip.textContent =
        "A câmera pode estar sendo usada por outro aplicativo. Feche-o e tente novamente.";

    } else {
      tip.textContent =
        "Não foi possível abrir a câmera. Verifique a conexão, a permissão e tente novamente.";
    }
  }
}

// ============================================
// PROCESSAMENTO DA CÂMERA
// ============================================

async function processCameraFrames() {
  if (!cameraStream || !handsController) return;

  if (video.readyState >= 2 && !processingFrame) {
    processingFrame = true;

    try {
      await handsController.send({
        image: video
      });

    } catch (error) {
      console.error("Erro ao processar imagem:", error);

    } finally {
      processingFrame = false;
    }
  }

  if (cameraStream) {
    cameraFrameId = requestAnimationFrame(processCameraFrames);
  }
}

// ============================================
// DESLIGAR A CÂMERA
// ============================================

function stopCamera() {
  if (cameraFrameId) {
    cancelAnimationFrame(cameraFrameId);
    cameraFrameId = null;
  }

  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  if (video) {
    video.srcObject = null;
  }

  processingFrame = false;

  if (handsController) {
    try {
      handsController.close();
    } catch (error) {
      console.warn("Não foi possível encerrar o MediaPipe:", error);
    }

    handsController = null;
  }
}

// ============================================
// RECONHECIMENTO DOS GESTOS
// ============================================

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

  // POSIÇÃO DA MÃO
  const palm = lm[9];

  const handX = (0.5 - palm.x) * 2;
  const handY = (0.5 - palm.y) * 2;

  targetRotationY = handX * 1.1;
  targetRotationX = handY * 0.75;

  // MÃO ABERTA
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

  // MOVIMENTO DE PINÇA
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

// ============================================
// INICIAR O PROJETO
// ============================================

startProject();
