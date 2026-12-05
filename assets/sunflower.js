(() => {
  window.cleanupSunflowerEffect?.();

  const musicContainer = document.getElementById("music-list");
  if (!musicContainer) return;

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  if (reducedMotion?.matches) return;

  const overlay = document.createElement("div");
  overlay.className = "sunflower-overlay";
  overlay.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  canvas.className = "sunflower-canvas";
  overlay.append(canvas);
  document.body.append(overlay);

  const context = canvas.getContext("2d", { alpha: true });
  if (!context) {
    overlay.remove();
    return;
  }

  const frameInterval = 1000 / 12;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let active = false;
  let frameId = 0;
  let lastFrameTime = 0;
  let playbackDarkMode = false;
  let skyline = [];

  const randomBetween = (min, max) => min + Math.random() * (max - min);

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches;
    pixelRatio = Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.5 : 1);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    skyline = [];
    let x = -12;
    while (x < width + 12) {
      const buildingWidth = randomBetween(34, 88);
      const buildingHeight = randomBetween(height * 0.08, height * 0.23);
      const columns = Math.max(1, Math.floor(buildingWidth / 15));
      const rows = Math.max(2, Math.floor(buildingHeight / 20));
      const windows = [];
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          if (Math.random() < 0.55) {
            windows.push({
              x: 7 + column * 15,
              y: 10 + row * 19,
              alpha: randomBetween(0.18, 0.56),
              color: Math.random() < 0.2 ? "255, 92, 126" : "255, 199, 105",
            });
          }
        }
      }
      skyline.push({ x, width: buildingWidth, height: buildingHeight, windows });
      x += buildingWidth - randomBetween(3, 11);
    }
  };

  const drawCity = () => {
    const horizon = height * 0.88;
    context.fillStyle = "rgba(5, 10, 29, 0.9)";
    context.fillRect(0, horizon, width, height - horizon);
    for (const building of skyline) {
      const y = horizon - building.height;
      context.fillStyle = "#080e27";
      context.fillRect(building.x, y, building.width, building.height + 3);
      context.fillStyle = "rgba(61, 111, 173, 0.18)";
      context.fillRect(building.x + building.width - 3, y, 3, building.height);
      for (const windowLight of building.windows) {
        context.fillStyle = `rgba(${windowLight.color}, ${windowLight.alpha})`;
        context.fillRect(building.x + windowLight.x, y + windowLight.y, 3, 6);
      }
    }
    context.fillStyle = "rgba(13, 23, 49, 0.78)";
    context.fillRect(0, height * 0.92, width, height * 0.08);
  };

  const drawCornerWeb = (side, time, opacity) => {
    const anchorX = side === "left" ? 0 : width;
    const anchorY = -5;
    const radius = Math.min(width * 0.42, height * 0.36);
    const startAngle = side === "left" ? 0.04 : Math.PI / 2 + 0.02;
    const endAngle = side === "left" ? Math.PI / 2 - 0.02 : Math.PI - 0.04;
    const pulse = 0.86 + Math.sin(time / 1350 + (side === "left" ? 0 : 1.2)) * 0.08;

    context.save();
    context.globalAlpha = opacity * pulse;
    context.lineWidth = Math.max(0.65, Math.min(width, height) * 0.0012);
    context.strokeStyle = "rgba(204, 232, 255, 0.72)";
    context.shadowColor = "rgba(63, 174, 255, 0.48)";
    context.shadowBlur = 4;
    for (let ray = 0; ray <= 8; ray += 1) {
      const angle = startAngle + ((endAngle - startAngle) * ray) / 8;
      context.beginPath();
      context.moveTo(anchorX, anchorY);
      context.lineTo(anchorX + Math.cos(angle) * radius, anchorY + Math.sin(angle) * radius);
      context.stroke();
    }
    context.shadowBlur = 0;
    for (let ring = 1; ring <= 6; ring += 1) {
      const ringRadius = (radius * ring) / 6;
      context.beginPath();
      context.arc(anchorX, anchorY, ringRadius, startAngle, endAngle);
      context.stroke();
    }
    context.restore();
  };

  const drawFrame = (time) => {
    if (!active) return;
    frameId = window.requestAnimationFrame(drawFrame);
    if (lastFrameTime && time - lastFrameTime < frameInterval) return;
    lastFrameTime = time;

    context.clearRect(0, 0, width, height);
    context.fillStyle = "rgba(3, 6, 22, 0.16)";
    context.fillRect(0, 0, width, height);
    drawCity();
    drawCornerWeb("left", time, 0.14);
    drawCornerWeb("right", time, 0.14);
    context.globalAlpha = 1;
  };

  const start = () => {
    if (active) return;
    active = true;
    lastFrameTime = 0;
    window.setPlaybackDarkMode?.(true, "sunflower");
    playbackDarkMode = true;
    overlay.classList.add("is-active");
    frameId = window.requestAnimationFrame(drawFrame);
  };

  const stop = () => {
    if (!active) return;
    active = false;
    window.cancelAnimationFrame(frameId);
    frameId = 0;
    context.clearRect(0, 0, width, height);
    overlay.classList.remove("is-active");
    if (playbackDarkMode) {
      window.setPlaybackDarkMode?.(false, "sunflower");
      playbackDarkMode = false;
    }
  };

  const isSunflower = (title = "") => String(title).normalize("NFKC").toLowerCase().includes("sunflower");

  const onMusicStateChange = (event) => {
    const detail = event.detail || {};
    if (detail.isPlaying && isSunflower(detail.title)) {
      start();
    } else {
      stop();
    }
  };

  const pageShell = document.querySelector(".page-shell");
  const pageObserver = new MutationObserver(() => {
    if (!musicContainer.isConnected) cleanup();
  });
  if (pageShell) pageObserver.observe(pageShell, { childList: true, subtree: true });

  const cleanup = () => {
    stop();
    pageObserver.disconnect();
    window.removeEventListener("site:music-statechange", onMusicStateChange);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pagehide", cleanup);
    overlay.remove();
    if (window.cleanupSunflowerEffect === cleanup) delete window.cleanupSunflowerEffect;
  };

  resize();
  window.addEventListener("site:music-statechange", onMusicStateChange);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pagehide", cleanup);
  window.cleanupSunflowerEffect = cleanup;
})();
