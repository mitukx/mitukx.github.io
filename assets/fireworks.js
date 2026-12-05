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
  const isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches;
  const frameInterval = 1000 / 24;
  const willowTrailPoints = 18;
  let active = false;
  let frameId = 0;
  let launchTimer = 0;
  let lastFrameTime = 0;
  let rockets = [];
  let sparks = [];

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    // A small retina buffer keeps thin sparks defined on phones without a full DPR-sized canvas.
    pixelRatio = Math.min(window.devicePixelRatio || 1, isCoarsePointer ? 1.5 : 1);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  };

  const randomBetween = (min, max) => min + Math.random() * (max - min);
  const shellPalettes = [
    { weight: 4, hue: 42, coreHue: 45, pistilHue: 50, tailHue: 29, saturation: 96, lightness: 64, goldChance: 0.32, speedMin: 3.8, speedMax: 7.4, lifeMin: 108, lifeMax: 148 },
    { weight: 2, hue: 2, coreHue: 7, pistilHue: 18, tailHue: 20, saturation: 94, lightness: 57, goldChance: 0.1, speedMin: 4.1, speedMax: 8.5, lifeMin: 78, lifeMax: 108 },
    { weight: 1, hue: 214, coreHue: 202, pistilHue: 190, tailHue: 39, saturation: 90, lightness: 65, goldChance: 0.08, speedMin: 4.2, speedMax: 8.4, lifeMin: 76, lifeMax: 106 },
    { weight: 1, hue: 142, coreHue: 128, pistilHue: 100, tailHue: 37, saturation: 82, lightness: 56, goldChance: 0.12, speedMin: 4, speedMax: 8.2, lifeMin: 82, lifeMax: 116 },
    { weight: 2, hue: 48, coreHue: 48, pistilHue: 48, tailHue: 39, saturation: 12, lightness: 88, goldChance: 0.25, speedMin: 3.8, speedMax: 8, lifeMin: 88, lifeMax: 124 },
  ];
  const willowPalette = {
    hue: 43,
    coreHue: 46,
    pistilHue: 49,
    tailHue: 34,
    saturation: 92,
    lightness: 76,
    goldChance: 0.94,
    speedMin: 2.8,
    speedMax: 4.6,
    lifeMin: 142,
    lifeMax: 174,
  };
  const paletteWeight = shellPalettes.reduce((total, palette) => total + palette.weight, 0);

  const chooseShellPalette = () => {
    let roll = Math.random() * paletteWeight;
    for (const palette of shellPalettes) {
      roll -= palette.weight;
      if (roll <= 0) return palette;
    }
    return shellPalettes[0];
  };

  const explode = (rocket) => {
    const palette = rocket.palette;
    const isWillow = rocket.isWillow;
    const count = Math.round(randomBetween(42, 58));
    for (let index = 0; index < count; index += 1) {
      const angle = randomBetween(0, Math.PI * 2);
      const isPistil = Math.random() < (isWillow ? 0.12 : 0.17);
      const isRemnant = Math.random() < (isWillow ? 0.26 : 0.2);
      const speed = randomBetween(palette.speedMin, palette.speedMax)
        * (isPistil ? randomBetween(0.48, 0.7) : 1)
        * (isRemnant ? randomBetween(0.48, 0.72) : 1)
        * (isWillow ? 1 : 1.18);
      const isGoldGlitter = Math.random() < palette.goldChance;
      const hue = ((isPistil ? palette.pistilHue : palette.hue) + randomBetween(-7, 7) + 360) % 360;
      const coreHue = (palette.coreHue + randomBetween(-4, 4) + 360) % 360;
      const tailHue = (palette.tailHue + randomBetween(-7, 7) + 360) % 360;
      const lifeScale = (isPistil ? randomBetween(0.72, 0.9) : 1)
        * (isWillow ? randomBetween(1.15, 1.35) : 1)
        * (isRemnant ? randomBetween(1.4, 1.75) : 1);
      sparks.push({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: isGoldGlitter ? "hsl(42 90% 68%)" : `hsl(${hue} ${palette.saturation + randomBetween(-5, 3)}% ${palette.lightness + randomBetween(-5, 4)}%)`,
        coreColor: `hsl(${coreHue} 38% 97%)`,
        emberColor: `hsl(${tailHue} 88% 50%)`,
        size: isRemnant
          ? randomBetween(0.5, 1.05)
          : randomBetween(isWillow ? 1.15 : 1.1, isWillow ? 2.25 : 2.35) * (isGoldGlitter && !isWillow ? 0.78 : 1),
        headSize: isRemnant ? randomBetween(0.75, 1.15) : randomBetween(isWillow ? 1.05 : 0.95, isWillow ? 1.8 : 1.75),
        brightness: isRemnant ? randomBetween(0.78, 1) : randomBetween(isWillow ? 0.92 : 0.82, 1),
        trailLength: isRemnant
          ? randomBetween(0.2, 0.8)
          : randomBetween(isWillow ? 7 : 2.5, isWillow ? 11.5 : 5.8) * (isGoldGlitter ? 0.9 : 1),
        trailOpacity: isRemnant ? randomBetween(0.4, 0.7) : randomBetween(isWillow ? 0.9 : 0.72, 1),
        drag: isRemnant
          ? randomBetween(0.94, 0.965)
          : randomBetween(isWillow ? 0.987 : 0.987, isWillow ? 0.992 : 0.995),
        gravity: isRemnant
          ? randomBetween(0.025, 0.06)
          : randomBetween(isWillow ? 0.085 : 0.02, isWillow ? 0.11 : 0.07),
        crosswind: randomBetween(-0.005, 0.005),
        life: randomBetween(palette.lifeMin, palette.lifeMax) * lifeScale,
        maxLife: palette.lifeMax * lifeScale,
        twinkle: isRemnant || Math.random() < 0.38,
        twinkleSpeed: randomBetween(0.006, 0.018),
        twinklePhase: randomBetween(0, Math.PI * 2),
        hasHalo: isRemnant ? Math.random() < 0.48 : Math.random() < (isWillow ? 0.46 : 0.32),
        angle,
        isWillow,
        trailHistory: isWillow ? new Float32Array(willowTrailPoints * 2) : null,
        trailHistoryIndex: 0,
        trailHistoryCount: 0,
        isRemnant,
        isPistil,
        isGoldGlitter,
      });
    }
    if (sparks.length > 500) sparks = sparks.slice(-500);
  };

  const launchRocket = () => {
    if (!active) return;
    const willowIndex = Math.floor(Math.random() * 2);
    for (let index = 0; index < 2; index += 1) {
      const isWillow = index === willowIndex;
      const palette = isWillow ? willowPalette : chooseShellPalette();
      rockets.push({
        x: randomBetween(width * 0.08, width * 0.92),
        y: height + 12,
        vx: randomBetween(-0.45, 0.45),
        vy: randomBetween(-7.2, -5.7),
        targetY: randomBetween(height * 0.12, height * 0.58),
        palette,
        isWillow,
        trailColor: "hsl(43 74% 88%)",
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
    // Draw each spark's short, individually sized trail instead of leaving full radial streaks.
    context.clearRect(0, 0, width, height);
    context.globalAlpha = 1;
    context.globalCompositeOperation = "lighter";
    context.lineCap = "round";

    let rocketCount = 0;
    for (let index = 0; index < rockets.length; index += 1) {
      const rocket = rockets[index];
      rocket.x += rocket.vx * delta;
      rocket.y += rocket.vy * delta;
      rocket.vy += 0.035 * delta;

      context.globalAlpha = 0.82;
      context.strokeStyle = rocket.trailColor;
      context.lineWidth = 1.55;
      context.beginPath();
      context.moveTo(rocket.x - rocket.vx * 1.6, rocket.y - rocket.vy * 1.6);
      context.lineTo(rocket.x, rocket.y);
      context.stroke();

      if (rocket.y <= rocket.targetY || rocket.vy >= -0.7) {
        explode(rocket);
        context.globalAlpha = 0.92;
        context.fillStyle = "hsl(45 28% 98%)";
        context.beginPath();
        context.arc(rocket.x, rocket.y, 2, 0, Math.PI * 2);
        context.fill();
        continue;
      }
      rockets[rocketCount] = rocket;
      rocketCount += 1;
    }
    rockets.length = rocketCount;

    let sparkCount = 0;
    for (let index = 0; index < sparks.length; index += 1) {
      const spark = sparks[index];
      const age = 1 - spark.life / spark.maxLife;
      const drag = Math.pow(spark.drag, delta);
      const crosswindX = -Math.sin(spark.angle) * spark.crosswind;
      const crosswindY = Math.cos(spark.angle) * spark.crosswind;
      const gravity = spark.isWillow ? spark.gravity * (0.55 + age * 1.45) : spark.gravity;
      spark.vx = spark.vx * drag + crosswindX * delta;
      spark.vy = spark.vy * drag + (gravity + crosswindY) * delta;
      spark.x += spark.vx * delta;
      spark.y += spark.vy * delta;
      spark.life -= delta;
      if (spark.life <= 0) continue;
      if (spark.trailHistory) {
        const historyIndex = spark.trailHistoryIndex;
        spark.trailHistory[historyIndex * 2] = spark.x;
        spark.trailHistory[historyIndex * 2 + 1] = spark.y;
        spark.trailHistoryIndex = (historyIndex + 1) % willowTrailPoints;
        spark.trailHistoryCount = Math.min(spark.trailHistoryCount + 1, willowTrailPoints);
      }

      const remainingLife = spark.life / spark.maxLife;
      const fade = Math.min(spark.life / 20, 1)
        * (spark.isRemnant ? Math.pow(remainingLife, 0.62) : remainingLife);
      const twinkle = spark.isRemnant
        ? 0.12 + 0.88 * Math.pow((Math.sin(time * spark.twinkleSpeed + spark.twinklePhase) + 1) / 2, 3)
        : spark.twinkle ? randomBetween(0.48, 1) : 1;
      const particleAlpha = fade * twinkle * spark.brightness;
      const trailLength = spark.trailLength * (1 - age * 0.3);
      const historyCount = spark.trailHistoryCount;
      const historyStart = (spark.trailHistoryIndex - historyCount + willowTrailPoints) % willowTrailPoints;
      const hasCurvedHistory = spark.trailHistory && historyCount >= 4;
      const tailX = hasCurvedHistory
        ? spark.trailHistory[historyStart * 2]
        : spark.x - spark.vx * trailLength;
      const tailY = hasCurvedHistory
        ? spark.trailHistory[historyStart * 2 + 1]
        : spark.y - spark.vy * trailLength;
      const trailColor = age > 0.72 ? spark.emberColor : spark.color;
      const trailGradient = context.createLinearGradient(tailX, tailY, spark.x, spark.y);
      trailGradient.addColorStop(0, trailColor.replace(")", " / 0)"));
      trailGradient.addColorStop(0.42, trailColor.replace(")", " / 0.78)"));
      trailGradient.addColorStop(1, age < 0.2 ? spark.coreColor : trailColor);
      context.globalAlpha = particleAlpha * spark.trailOpacity;
      context.strokeStyle = trailGradient;
      context.lineWidth = spark.size * (spark.isGoldGlitter && !spark.isWillow ? 0.82 : 1);
      context.beginPath();
      context.moveTo(tailX, tailY);
      if (hasCurvedHistory) {
        const midpointIndex = (historyStart + Math.floor(historyCount / 2)) % willowTrailPoints;
        const midpointX = spark.trailHistory[midpointIndex * 2];
        const midpointY = spark.trailHistory[midpointIndex * 2 + 1];
        const controlX = midpointX * 2 - (tailX + spark.x) / 2;
        const controlY = midpointY * 2 - (tailY + spark.y) / 2;
        context.quadraticCurveTo(controlX, controlY, spark.x, spark.y);
      } else {
        context.lineTo(spark.x, spark.y);
      }
      context.stroke();
      if (spark.hasHalo && age < (spark.isRemnant ? 0.98 : 0.72)) {
        context.globalAlpha = particleAlpha * (spark.isRemnant ? 0.4 : 0.28);
        context.fillStyle = trailColor;
        context.beginPath();
        context.arc(spark.x, spark.y, spark.headSize * (spark.isRemnant ? 4 : 3.1), 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = Math.min(particleAlpha * 1.3, 1);
      context.fillStyle = age < 0.2 ? spark.coreColor : trailColor;
      const speed = Math.max(Math.hypot(spark.vx, spark.vy), 0.001);
      const directionX = spark.vx / speed;
      const directionY = spark.vy / speed;
      const normalX = -directionY;
      const normalY = directionX;
      const headPulse = spark.isRemnant ? 0.75 + twinkle * 0.55 : 1;
      const headLength = spark.headSize * 1.65 * headPulse;
      const headWidth = spark.headSize * 0.72 * headPulse;
      const noseX = spark.x + directionX * headLength;
      const noseY = spark.y + directionY * headLength;
      const tailHeadX = spark.x - directionX * headLength * 0.58;
      const tailHeadY = spark.y - directionY * headLength * 0.58;
      context.beginPath();
      context.moveTo(noseX, noseY);
      context.quadraticCurveTo(
        spark.x + normalX * headWidth,
        spark.y + normalY * headWidth,
        tailHeadX,
        tailHeadY,
      );
      context.quadraticCurveTo(
        spark.x - normalX * headWidth,
        spark.y - normalY * headWidth,
        noseX,
        noseY,
      );
      context.closePath();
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
    window.setPlaybackDarkMode?.(isPlayingFireworksTrack, "fireworks");
    if (!animationEnabled) {
      stop();
      return;
    }
    if (isPlayingFireworksTrack) start();
    else stop();
  };

  const pageShell = document.querySelector(".page-shell");
  const pageObserver = new MutationObserver(() => {
    if (!musicContainer.isConnected) cleanup();
  });
  if (pageShell) pageObserver.observe(pageShell, { childList: true, subtree: true });

  const cleanup = () => {
    stop();
    window.setPlaybackDarkMode?.(false, "fireworks");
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
