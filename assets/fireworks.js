(() => {
  window.cleanupFireworks?.();

  const musicContainer = document.getElementById("music-list");
  if (!musicContainer) return;

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const animationEnabled = !reducedMotion?.matches;

  const canvas = document.createElement("canvas");
  canvas.className = "fireworks-overlay";
  canvas.setAttribute("aria-hidden", "true");
  canvas.tabIndex = -1;
  document.body.appendChild(canvas);

  const context = canvas.getContext("2d", { alpha: true });
  if (!context) {
    canvas.remove();
    return;
  }

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  const frameInterval = 1000 / 24;
  let active = false;
  let frameId = 0;
  let launchTimer = 0;
  let lastFrameTime = 0;
  let rockets = [];
  let sparks = [];

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    // Keep the backing canvas at CSS resolution to avoid oversized retina buffers.
    pixelRatio = 1;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  };

  const randomBetween = (min, max) => min + Math.random() * (max - min);

  const explode = (rocket) => {
    const count = Math.round(randomBetween(42, 58));
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count + randomBetween(-0.045, 0.045);
      const speed = randomBetween(3.6, 9.6);
      const hue = rocket.hue + randomBetween(-13, 13);
      sparks.push({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: `hsl(${hue} 100% 68%)`,
        size: randomBetween(2.4, 4),
        life: randomBetween(80, 115),
        maxLife: 115,
        twinkle: Math.random() < 0.38,
      });
    }
    if (sparks.length > 500) sparks = sparks.slice(-500);
  };

  const launchRocket = () => {
    if (!active) return;
    for (let index = 0; index < 2; index += 1) {
      rockets.push({
        x: randomBetween(width * 0.08, width * 0.92),
        y: height + 12,
        vx: randomBetween(-0.45, 0.45),
        vy: randomBetween(-7.2, -5.7),
        targetY: randomBetween(height * 0.12, height * 0.58),
        hue: randomBetween(28, 340),
      });
    }
    launchTimer = window.setTimeout(launchRocket, randomBetween(1800, 2250));
  };

  const drawFrame = (time) => {
    if (!active) return;
    frameId = window.requestAnimationFrame(drawFrame);
    if (lastFrameTime && time - lastFrameTime < frameInterval) return;
    const delta = lastFrameTime ? Math.min((time - lastFrameTime) / 16.67, 3) : 1;
    lastFrameTime = time;
    const friction = Math.pow(0.99, delta);
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = "lighter";

    let rocketCount = 0;
    for (let index = 0; index < rockets.length; index += 1) {
      const rocket = rockets[index];
      rocket.x += rocket.vx * delta;
      rocket.y += rocket.vy * delta;
      rocket.vy += 0.035 * delta;

      context.globalAlpha = 0.82;
      context.strokeStyle = `hsl(${rocket.hue} 100% 72%)`;
      context.lineWidth = 2.5;
      context.beginPath();
      context.moveTo(rocket.x - rocket.vx * 1.6, rocket.y - rocket.vy * 1.6);
      context.lineTo(rocket.x, rocket.y);
      context.stroke();

      if (rocket.y <= rocket.targetY || rocket.vy >= -0.7) {
        explode(rocket);
        continue;
      }
      rockets[rocketCount] = rocket;
      rocketCount += 1;
    }
    rockets.length = rocketCount;

    let sparkCount = 0;
    for (let index = 0; index < sparks.length; index += 1) {
      const spark = sparks[index];
      spark.x += spark.vx * delta;
      spark.y += spark.vy * delta;
      spark.vx *= friction;
      spark.vy = spark.vy * friction + 0.035 * delta;
      spark.life -= delta;
      if (spark.life <= 0) continue;

      const fade = Math.min(spark.life / 16, 1) * (spark.life / spark.maxLife);
      const twinkle = spark.twinkle ? randomBetween(0.58, 1) : 1;
      context.globalAlpha = fade * twinkle;
      context.fillStyle = spark.color;
      context.beginPath();
      context.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
      context.fill();
      sparks[sparkCount] = spark;
      sparkCount += 1;
    }
    sparks.length = sparkCount;

    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
  };

  const start = () => {
    if (active) return;
    active = true;
    lastFrameTime = 0;
    canvas.classList.add("is-active");
    launchRocket();
    frameId = window.requestAnimationFrame(drawFrame);
  };

  const stop = () => {
    if (!active) return;
    active = false;
    window.clearTimeout(launchTimer);
    window.cancelAnimationFrame(frameId);
    frameId = 0;
    rockets = [];
    sparks = [];
    context.clearRect(0, 0, width, height);
    canvas.classList.remove("is-active");
  };

  const isUchiageHanabi = (title = "") => {
    const normalizedTitle = String(title).normalize("NFKC").toLowerCase();
    return /打上花火|打ち上げ花火|uchiage[\s_-]*hanabi/.test(normalizedTitle);
  };

  const onMusicStateChange = (event) => {
    const detail = event.detail || {};
    const isPlayingFireworksTrack = detail.isPlaying && isUchiageHanabi(detail.title);
    window.setPlaybackDarkMode?.(isPlayingFireworksTrack);
    if (isPlayingFireworksTrack && animationEnabled) start();
    else stop();
  };

  const pageShell = document.querySelector(".page-shell");
  const pageObserver = new MutationObserver(() => {
    if (!musicContainer.isConnected) cleanup();
  });
  if (pageShell) pageObserver.observe(pageShell, { childList: true, subtree: true });

  const cleanup = () => {
    stop();
    window.setPlaybackDarkMode?.(false);
    pageObserver.disconnect();
    window.removeEventListener("site:music-statechange", onMusicStateChange);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pagehide", cleanup);
    canvas.remove();
    if (window.cleanupFireworks === cleanup) delete window.cleanupFireworks;
  };

  resize();
  window.addEventListener("site:music-statechange", onMusicStateChange);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pagehide", cleanup);
  window.cleanupFireworks = cleanup;
})();
