(() => {
  window.cleanupDragonNightEffect?.();

  const musicContainer = document.getElementById("music-list");
  if (!musicContainer) return;

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const animationEnabled = !reducedMotion?.matches;
  const frameInterval = 1000 / 24;

  const overlay = document.createElement("canvas");
  overlay.className = "dragon-night-overlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.tabIndex = -1;
  document.body.append(overlay);

  const context = overlay.getContext("2d", { alpha: true });
  if (!context) {
    overlay.remove();
    return;
  }

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let active = false;
  let playbackDarkMode = false;
  let frameId = 0;
  let lastFrameTime = 0;
  let stars = [];
  let snowflakes = [];

  const randomBetween = (min, max) => min + Math.random() * (max - min);

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches;
    pixelRatio = Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.5 : 1);
    overlay.width = Math.round(width * pixelRatio);
    overlay.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const starCount = Math.min(100, Math.max(36, Math.round((width * height) / 15000)));
    stars = Array.from({ length: starCount }, (_, index) => ({
      x: randomBetween(0, width),
      y: randomBetween(0, height),
      radius: index % 8 === 0 ? randomBetween(1.7, 2.7) : randomBetween(0.62, 1.52),
      phase: randomBetween(0, Math.PI * 2),
      twinkleSpeed: randomBetween(0.8, 2.5),
      sparkle: index % 8 === 0,
      tint: Math.random() < 0.2 ? "255, 236, 202" : "224, 239, 255",
    }));

    const snowCount = Math.min(88, Math.max(28, Math.round((width * height) / 18000)));
    snowflakes = Array.from({ length: snowCount }, (_, index) => ({
      x: randomBetween(0, width),
      y: randomBetween(0, height),
      radius: index % 4 === 0 ? randomBetween(4.2, 6.4) : randomBetween(2.3, 4.1),
      opacity: randomBetween(0.34, 0.76),
      fallSpeed: randomBetween(16, 34),
      drift: randomBetween(5, 15),
      phase: randomBetween(0, Math.PI * 2),
      rotation: randomBetween(0, Math.PI * 2),
      rotationSpeed: randomBetween(-0.16, 0.16),
    }));
  };

  const drawNightSky = () => {
    context.save();
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "rgba(11, 22, 48, 0.56)");
    sky.addColorStop(0.48, "rgba(5, 10, 24, 0.3)");
    sky.addColorStop(1, "rgba(0, 0, 0, 0.42)");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    const moonlessHaze = context.createRadialGradient(width * 0.52, height * 0.16, 0, width * 0.52, height * 0.16, Math.max(width, height) * 0.72);
    moonlessHaze.addColorStop(0, "rgba(33, 52, 91, 0.2)");
    moonlessHaze.addColorStop(0.48, "rgba(18, 31, 59, 0.09)");
    moonlessHaze.addColorStop(1, "rgba(3, 7, 18, 0)");
    context.fillStyle = moonlessHaze;
    context.fillRect(0, 0, width, height);
    context.restore();
  };

  const drawStars = (time) => {
    context.save();
    context.lineCap = "round";
    for (const star of stars) {
      const wave = animationEnabled ? (Math.sin(time * 0.001 * star.twinkleSpeed + star.phase) + 1) / 2 : 0.72;
      const alpha = 0.2 + wave * wave * 0.8;
      const radius = star.radius * (0.86 + wave * 0.28);
      context.globalAlpha = alpha;
      context.fillStyle = `rgba(${star.tint}, 1)`;
      context.shadowColor = `rgba(${star.tint}, 0.9)`;
      context.shadowBlur = star.sparkle ? radius * (1.6 + wave) : 0;
      context.beginPath();
      context.arc(star.x, star.y, radius, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;

      if (star.sparkle && wave > 0.7) {
        const glint = (wave - 0.7) / 0.3;
        const arm = radius * (3.8 + wave * 2.5);
        context.globalAlpha = glint * 0.72;
        context.strokeStyle = `rgba(${star.tint}, 1)`;
        context.lineWidth = 0.7;
        context.beginPath();
        context.moveTo(star.x - arm, star.y);
        context.lineTo(star.x + arm, star.y);
        context.moveTo(star.x, star.y - arm);
        context.lineTo(star.x, star.y + arm);
        context.stroke();
        context.globalAlpha = glint * 0.3;
        context.beginPath();
        context.moveTo(star.x - arm * 0.48, star.y - arm * 0.48);
        context.lineTo(star.x + arm * 0.48, star.y + arm * 0.48);
        context.moveTo(star.x + arm * 0.48, star.y - arm * 0.48);
        context.lineTo(star.x - arm * 0.48, star.y + arm * 0.48);
        context.stroke();
      }
    }
    context.restore();
  };

  const drawSnow = (time, deltaSeconds) => {
    context.save();
    for (const flake of snowflakes) {
      if (animationEnabled) {
        flake.y += flake.fallSpeed * deltaSeconds;
        flake.x += (Math.sin(time * 0.0007 + flake.phase) * flake.drift + 1.2) * deltaSeconds;
        flake.rotation += flake.rotationSpeed * deltaSeconds;
        if (flake.y > height + 4) {
          flake.y = randomBetween(-24, -4);
          flake.x = randomBetween(0, width);
        }
        if (flake.x > width + 4) flake.x = -4;
      }

      context.globalAlpha = flake.opacity * (0.88 + Math.sin(time * 0.0013 + flake.phase) * 0.12);
      context.save();
      context.translate(flake.x, flake.y);
      context.rotate(flake.rotation);
      context.strokeStyle = "rgba(226, 241, 255, 0.96)";
      context.lineWidth = Math.max(0.65, flake.radius * 0.12);
      context.lineCap = "round";
      context.beginPath();
      for (let arm = 0; arm < 6; arm += 1) {
        const angle = (arm / 6) * Math.PI * 2;
        const endX = Math.cos(angle) * flake.radius;
        const endY = Math.sin(angle) * flake.radius;
        context.moveTo(0, 0);
        context.lineTo(endX, endY);

        for (const fraction of [0.42, 0.7]) {
          const branchX = endX * fraction;
          const branchY = endY * fraction;
          const branchLength = flake.radius * (fraction < 0.5 ? 0.25 : 0.19);
          for (const side of [-1, 1]) {
            const branchAngle = angle + side * Math.PI / 3;
            context.moveTo(branchX, branchY);
            context.lineTo(
              branchX + Math.cos(branchAngle) * branchLength,
              branchY + Math.sin(branchAngle) * branchLength,
            );
          }
        }
      }
      context.stroke();
      context.beginPath();
      context.arc(0, 0, Math.max(0.55, flake.radius * 0.11), 0, Math.PI * 2);
      context.fillStyle = "rgba(246, 251, 255, 0.96)";
      context.fill();
      context.restore();
    }
    context.restore();
  };

  const drawFrame = (time) => {
    if (!active) return;
    if (animationEnabled) frameId = window.requestAnimationFrame(drawFrame);
    if (lastFrameTime && time - lastFrameTime < frameInterval) return;
    const deltaSeconds = lastFrameTime ? Math.min((time - lastFrameTime) / 1000, 0.06) : 1 / 24;
    lastFrameTime = time;

    context.clearRect(0, 0, width, height);
    drawNightSky();
    drawStars(time);
    drawSnow(time, deltaSeconds);
  };

  const start = () => {
    if (active) return;
    active = true;
    playbackDarkMode = true;
    window.setPlaybackDarkMode?.(true, "dragon-night");
    lastFrameTime = 0;
    overlay.classList.add("is-active");
    if (animationEnabled) frameId = window.requestAnimationFrame(drawFrame);
    else drawFrame(performance.now());
  };

  const stop = () => {
    if (active) {
      active = false;
      window.cancelAnimationFrame(frameId);
      frameId = 0;
      context.clearRect(0, 0, width, height);
      overlay.classList.remove("is-active");
    }
    if (playbackDarkMode) {
      playbackDarkMode = false;
      window.setPlaybackDarkMode?.(false, "dragon-night");
    }
  };

  const isDragonNight = (title = "") => String(title).normalize("NFKC").trim().toLowerCase() === "dragon night";

  const onMusicStateChange = (event) => {
    const detail = event.detail || {};
    if (detail.isPlaying && isDragonNight(detail.title)) start();
    else stop();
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
    if (window.cleanupDragonNightEffect === cleanup) delete window.cleanupDragonNightEffect;
  };

  resize();
  window.addEventListener("site:music-statechange", onMusicStateChange);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pagehide", cleanup);
  window.cleanupDragonNightEffect = cleanup;
})();
