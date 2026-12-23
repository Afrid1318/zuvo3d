(() => {
  const canvas = document.getElementById("particle-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let trails = [];
  let animationId = null;
  let isTabVisible = !document.hidden;

  const GOLD_PALETTE = [
    "rgba(242, 212, 121, ", // #F2D479
    "rgba(213, 173, 59, ",  // #D5AD3B
    "rgba(255, 243, 204, ", // #FFF3CC
    "rgba(184, 142, 36, "   // #B88E24
  ];

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initEntities();
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function createParticle() {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      radius: randomBetween(0.9, 2.5),
      vx: randomBetween(-0.22, 0.22),
      vy: randomBetween(-0.48, -0.14),
      alpha: randomBetween(0.22, 0.78),
      pulseSpeed: randomBetween(0.012, 0.032),
      phase: Math.random() * Math.PI * 2,
      colorPrefix: GOLD_PALETTE[Math.floor(Math.random() * GOLD_PALETTE.length)]
    };
  }

  function createTrail() {
    const horizontal = Math.random() > 0.35;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      length: randomBetween(38, 110),
      speed: randomBetween(1.4, 3.2),
      angle: horizontal ? randomBetween(-0.18, 0.18) : randomBetween(-1.2, -0.85),
      alpha: randomBetween(0.12, 0.34),
      width: randomBetween(1, 1.8),
      colorPrefix: GOLD_PALETTE[Math.floor(Math.random() * 2)]
    };
  }

  function initEntities() {
    const isCompact = width < 640;
    const particleCount = isCompact ? 26 : Math.min(68, Math.floor((width * height) / 22000));
    const trailCount = isCompact ? 5 : 11;

    particles = Array.from({ length: particleCount }, createParticle);
    trails = Array.from({ length: trailCount }, createTrail);
  }

  function drawFrame() {
    ctx.clearRect(0, 0, width, height);

    // Draw subtle light trails
    for (let i = 0; i < trails.length; i++) {
      const t = trails[i];
      const dx = Math.cos(t.angle) * t.speed;
      const dy = Math.sin(t.angle) * t.speed;
      t.x += dx;
      t.y += dy;

      if (t.x > width + t.length || t.y < -t.length || t.y > height + t.length) {
        t.x = -t.length * 0.6;
        t.y = Math.random() * height;
      }

      const endX = t.x - Math.cos(t.angle) * t.length;
      const endY = t.y - Math.sin(t.angle) * t.length;
      const grad = ctx.createLinearGradient(t.x, t.y, endX, endY);
      grad.addColorStop(0, `${t.colorPrefix}${t.alpha})`);
      grad.addColorStop(1, `${t.colorPrefix}0)`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = t.width;
      ctx.beginPath();
      ctx.moveTo(t.x, t.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }

    // Draw glowing particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.phase += p.pulseSpeed;

      if (p.y < -12) {
        p.y = height + 12;
        p.x = Math.random() * width;
      }
      if (p.x < -12) p.x = width + 12;
      if (p.x > width + 12) p.x = -12;

      const currentAlpha = Math.max(0.08, p.alpha * (0.65 + 0.35 * Math.sin(p.phase)));

      // Soft outer glow
      ctx.fillStyle = `${p.colorPrefix}${(currentAlpha * 0.25).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Crisp core
      ctx.fillStyle = `${p.colorPrefix}${currentAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!motionQuery.matches && isTabVisible) {
      animationId = window.requestAnimationFrame(drawFrame);
    }
  }

  function startAnimation() {
    if (animationId !== null) {
      window.cancelAnimationFrame(animationId);
      animationId = null;
    }
    if (motionQuery.matches) {
      drawFrame(); // Render one calm static frame
      return;
    }
    if (isTabVisible) {
      animationId = window.requestAnimationFrame(drawFrame);
    }
  }

  // Subtle ambient pointer spotlight on non-touch devices
  window.addEventListener(
    "pointermove",
    (event) => {
      if (motionQuery.matches || event.pointerType === "touch") return;
      const xPct = ((event.clientX / window.innerWidth) * 100).toFixed(2);
      const yPct = ((event.clientY / window.innerHeight) * 100).toFixed(2);
      root.style.setProperty("--pointer-x", `${xPct}%`);
      root.style.setProperty("--pointer-y", `${yPct}%`);
    },
    { passive: true }
  );

  document.addEventListener("visibilitychange", () => {
    isTabVisible = !document.hidden;
    if (isTabVisible) {
      startAnimation();
    } else if (animationId !== null) {
      window.cancelAnimationFrame(animationId);
      animationId = null;
    }
  });

  motionQuery.addEventListener("change", startAnimation);
  window.addEventListener("resize", resizeCanvas, { passive: true });

  resizeCanvas();
  startAnimation();
})();
