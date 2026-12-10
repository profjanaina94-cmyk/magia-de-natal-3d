
async function startCamera() {
  if (!window.Hands) {
    tip.textContent = "Não foi possível carregar o reconhecimento de mãos. Verifique sua conexão.";
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    tip.textContent = "Câmera indisponível. Abra o projeto pelo link HTTPS.";
    return;
  }

  // Verifica se a transmissão anterior ainda está funcionando
  const cameraIsLive = cameraStream &&
    cameraStream.getVideoTracks().some(track => track.readyState === "live");

  if (cameraIsLive) {
    statusText.textContent = "Câmera ativa";
    statusDot.classList.add("live");
    tip.textContent = "Câmera ativa! Mostre uma mão diante dela.";
    return;
  }

  // Limpa uma transmissão antiga ou interrompida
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

    if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
      tip.textContent = "Acesso à câmera negado. Autorize a câmera nas configurações do Chrome.";

    } else if (err.name === "NotFoundError") {
      tip.textContent = "Nenhuma câmera foi encontrada.";

    } else {
      tip.textContent = "Não foi possível iniciar a câmera. Verifique as permissões do navegador e tente novamente.";
    }
  }
}
