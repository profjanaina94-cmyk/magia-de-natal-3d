
const canvas = document.getElementById("scene");
const video = document.getElementById("webcam");
const statusText = document.getElementById("statusText");
const statusDot = document.getElementById("statusDot");
const handStatus = document.getElementById("handStatus");
const shapeName = document.getElementById("shapeName");
const tip = document.getElementById("tip");

let scene, camera, renderer, cloud, geometry;
let positions = [], targets = [];

const IS_MOBILE =
  window.matchMedia("(max-width: 700px)").matches ||
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

const COUNT = IS_MOBILE ? 3000 : 5200;

let currentShape = 0;
let spread = 0;
let targetRotationY = 0;
let targetRotationX = 0;
let lastPinch = 0;
let cameraStream = null;
let cameraFrameId = null;
let processingFrame = false;
let pointerDown = false;
let lastPointerX = 0;
let lastPointerY = 0;

const shapes = [
  { name: "Esfera de partículas", color: 0x8beaff, make: spherePoints },
  { name: "Floco de neve", color: 0xb9f5ff, make: snowflakePoints },
  { name: "Árvore de Natal", color: 0x48ffc0, make: treePoints },
  { name: "Presente mágico", color: 0xff5d83, make: giftPoints },
  { name: "Coração luminoso", color: 0xff83bd, make: heartPoints },
  { name: "Espiral cósmica", color: 0x9e9aff, make: spiralPoints },
  { name: "SENAC RORAIMA", color: 0xff8a00, make: senacPoints },
  { name: "Rena de Natal", color: 0xffb347, make: renaPoints },
  { name: "ECOLUZ", color: 0x39ff72, make: ecoluzPoints }
];

initThree();
animate();

document.getElementById("nextShape").addEventListener("click", nextShape);
document.getElementById("startCamera").addEventListener("click", startCamera);

// CONTROLE PELO MOUSE OU TOQUE
canvas.style.touchAction = "none";

canvas.addEventListener("pointerdown", event => {
  pointerDown = true;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;

  if (canvas.setPointerCapture) {
    canvas.setPointerCapture(event.pointerId);
  }
});

canvas.addEventListener("pointermove", event => {
  if (!pointerDown) return;

  const dx = event.clientX - lastPointerX;
  const dy = event.clientY - lastPointerY;

  targetRotationY += dx * 0.008;
  targetRotationX += dy * 0.006;

  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
});

["pointerup", "pointercancel", "lostpointercapture"].forEach(type => {
  canvas.addEventListener(type, () => {
    pointerDown = false;
  });
});

// INICIALIZAÇÃO THREE.JS
function initThree() {
  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(
    55,
    innerWidth / innerHeight,
    0.1,
    100
  );

  camera.position.z = 9;

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.35 : 1.75)
  );

  renderer.setSize(innerWidth, innerHeight);

  geometry = new THREE.BufferGeometry();

  positions = new Float32Array(COUNT * 3);
  targets = shapes[0].make(COUNT);

  positions.set(targets);

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(positions, 3)
  );

  const material = new THREE.PointsMaterial({
    color: shapes[0].color,
    size: 0.035,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true
  });

  cloud = new THREE.Points(geometry, material);

  // POSICIONAMENTO DA ANIMAÇÃO
  // No celular, desloca as partículas para baixo
  // para não ficarem atrás da caixa de controles.
  if (IS_MOBILE) {
    cloud.position.y = -0.85;
    cloud.scale.set(0.82, 0.82, 0.82);
  }

  scene.add(cloud);

  window.addEventListener("resize", onResize);
}

// REDIMENSIONAMENTO
function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, width <= 700 ? 1.35 : 1.75)
  );
}

// PRÓXIMA FORMA
function nextShape() {
  currentShape = (currentShape + 1) % shapes.length;

  targets = shapes[currentShape].make(COUNT);

  cloud.material.color.setHex(shapes[currentShape].color);

  shapeName.textContent = shapes[currentShape].name;
}

// ANIMAÇÃO DAS PARTÍCULAS
function animate() {
  requestAnimationFrame(animate);

  const p = geometry.attributes.position.array;
  const time = performance.now() * 0.001;

  for (let i = 0; i < COUNT; i++) {
    const k = i * 3;

    const expand = 1 + spread * 1.9;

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
    const t = i / n * Math.PI * 14;
    const r = 0.12 + i / n * 2.1;

    a[i * 3] = Math.cos(t) * r;
    a[i * 3 + 1] = (i / n - 0.5) * 2.6;
    a[i * 3 + 2] = Math.sin(t) * r;
  }

  return a;
}

// SENAC RORAIMA
function senacPoints(n) {
  const c = document.createElement("canvas");

  c.width = 1000;
  c.height = 400;

  const ctx = c.getContext("2d");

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

// RENA DE CORPO INTEIRO, VISTA DE LADO
function renaPoints(n) {
  const c = document.createElement("canvas");

  c.width = 1000;
  c.height = 500;

  const ctx = c.getContext("2d");

  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // CORPO
  ctx.beginPath();
  ctx.ellipse(445, 270, 165, 72, -0.04, 0, Math.PI * 2);
  ctx.fill();

  // QUADRIL E PEITO
  ctx.beginPath();
  ctx.ellipse(325, 270, 65, 68, 0, 0, Math.PI * 2);
  ctx.ellipse(555, 275, 65, 67, 0, 0, Math.PI * 2);
  ctx.fill();

  // PESCOÇO
  ctx.beginPath();
  ctx.moveTo(550, 235);
  ctx.quadraticCurveTo(610, 190, 650, 135);
  ctx.quadraticCurveTo(680, 115, 710, 145);
  ctx.lineTo(675, 265);
  ctx.quadraticCurveTo(620, 295, 570, 300);
  ctx.closePath();
  ctx.fill();

  // CABEÇA
  ctx.beginPath();
  ctx.ellipse(700, 130, 58, 43, -0.18, 0, Math.PI * 2);
  ctx.fill();

  // FOCINHO
  ctx.beginPath();
  ctx.moveTo(735, 135);
  ctx.quadraticCurveTo(780, 135, 805, 160);
  ctx.quadraticCurveTo(780, 180, 745, 165);
  ctx.closePath();
  ctx.fill();

  // ORELHA
  ctx.beginPath();
  ctx.ellipse(655, 92, 13, 31, -0.8, 0, Math.PI * 2);
  ctx.fill();

  // CAUDA
  ctx.beginPath();
  ctx.moveTo(290, 255);
  ctx.quadraticCurveTo(260, 225, 235, 238);
  ctx.quadraticCurveTo(245, 265, 290, 278);
  ctx.fill();

  // GALHADAS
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

  // PATAS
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

  // CASCOS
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

  // OLHO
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

// ECOLUZ
function ecoluzPoints(n) {
  const c = document.createElement("canvas");

  c.width = 1200;
  c.height = 400;

  const ctx = c.getContext("2d");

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

// CÂMERA E RECONHECIMENTO DE GESTOS
async function startCamera() {
  if (!window.Hands) {
    tip.textContent = "Não foi possível carregar o reconhecimento de mãos. Verifique sua conexão.";
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    tip.textContent = "Câmera indisponível. Abra o projeto pelo link HTTPS do GitHub Pages.";
    return;
  }

  const cameraIsLive = cameraStream &&
    cameraStream.getVideoTracks().some(track => track.readyState === "live");

  if (cameraIsLive) {
    statusText.textContent = "Câmera ativa";
    statusDot.classList.add("live");
    tip.textContent = "Câmera ativa! Mostre uma mão diante dela.";
    return;
  }

  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  try {
    tip.textContent = "Solicitando acesso à câmera...";

    const hands = new Hands({
      locateFile: file =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: IS_MOBILE ? 0 : 1,
      minDetectionConfidence: 0.65,
      minTrackingConfidence: 0.6
    });

    hands.onResults(onHandResults);

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: "user" },
        width: { ideal: IS_MOBILE ? 480 : 640 },
        height: { ideal: IS_MOBILE ? 360 : 480 }
      }
    });

    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;

    await video.play();

    cameraStream = stream;

    statusText.textContent = "Câmera ativa";
    statusDot.classList.add("live");
    tip.textContent = "Câmera ativa! Mostre uma mão diante dela.";

    stream.getVideoTracks()[0].addEventListener("ended", () => {
      cameraStream = null;
      statusText.textContent = "Câmera desligada";
      statusDot.classList.remove("live");
      handStatus.textContent = "Aguardando mão...";
      tip.textContent = "A câmera foi interrompida. Toque em Ativar câmera para tentar novamente.";
    });

    const processFrame = async () => {
      if (!cameraStream) return;

      if (video.readyState >= 2 && !processingFrame) {
        processingFrame = true;

        try {
          await hands.send({ image: video });
        } catch (err) {
          console.error("Erro no reconhecimento:", err);
        }

        processingFrame = false;
      }

      if (cameraStream) {
        cameraFrameId = requestAnimationFrame(processFrame);
      }
    };

    processFrame();

  } catch (err) {
    console.error("Erro ao iniciar câmera:", err);

    if (video.srcObject) {
      video.srcObject.getTracks().forEach(track => track.stop());
      video.srcObject = null;
    }

    cameraStream = null;
    statusText.textContent = "Câmera desligada";
    statusDot.classList.remove("live");

    if (
      err.name === "NotAllowedError" ||
      err.name === "PermissionDeniedError"
    ) {
      tip.textContent = "Acesso à câmera negado. Autorize a câmera nas configurações do Chrome.";

    } else if (err.name === "NotFoundError") {
      tip.textContent = "Nenhuma câmera foi encontrada.";

    } else {
      tip.textContent = "Não foi possível iniciar a câmera. Verifique as permissões do navegador e tente novamente.";
    }
  }
}

// LEITURA DOS GESTOS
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
