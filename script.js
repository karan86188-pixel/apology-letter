(function () {
  'use strict';

  const envelopeTrigger = document.getElementById('envelope-trigger');
  const envelopeSection = document.getElementById('envelope-section');
  const letterSection = document.getElementById('letter-section');
  const btnForgive = document.getElementById('btn-forgive');
  const btnThink = document.getElementById('btn-think');
  const thinkSlot = document.getElementById('think-slot');
  const thinkHint = document.getElementById('think-hint');
  const responseOptions = document.getElementById('response-options');
  const celebrationBanner = document.getElementById('celebration-banner');
  const btnReplay = document.getElementById('btn-replay');
  const catRose = document.getElementById('cat-rose');
  const catCrying = document.getElementById('cat-crying');
  const catCryingCaption = document.getElementById('cat-crying-caption');
  const ambientLayer = document.getElementById('ambient-layer');
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');

  const prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let envelopeOpened = false;
  let thinkDisintegrated = false;
  let celebrated = false;
  let dpr = 1;
  let viewW = 0;
  let viewH = 0;

  // Soft haptic tap helper (Android & supported browsers; silent no-op elsewhere)
  function haptic(pattern) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(pattern); } catch (_) { /* ignore */ }
    }
  }

  /* ---------------------------------------------------------
     Ambient Twinkling Sparkles Background
     --------------------------------------------------------- */
  function spawnAmbientSparkles() {
    if (prefersReducedMotion || !ambientLayer) return;
    const isSmall = window.innerWidth < 600;
    const count = isSmall ? 18 : 28;
    const svgPath = 'M12 2C13 8.2 15.8 11 22 12c-6.2 1-9 3.8-10 10-1-6.2-3.8-9-10-10 6.2-1 9-3.8 10-10z';
    const colors = ['#EC608B', '#F48FB1', '#FDE047', '#FFFFFF', '#FFB1C3', '#F9A8C0'];

    ambientLayer.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'ambient-sparkle';
      const size = 10 + Math.random() * (isSmall ? 12 : 16);
      span.style.left = (Math.random() * 94 + 3).toFixed(1) + '%';
      span.style.top = (Math.random() * 92 + 4).toFixed(1) + '%';
      span.style.color = colors[Math.floor(Math.random() * colors.length)];
      span.style.setProperty('--dur', (2.2 + Math.random() * 2.8).toFixed(2) + 's');
      span.style.setProperty('--delay', (-Math.random() * 5).toFixed(2) + 's');
      span.style.setProperty('--max-op', (0.55 + Math.random() * 0.4).toFixed(2));
      span.innerHTML =
        '<svg viewBox="0 0 24 24" width="' + size.toFixed(0) + '" height="' + size.toFixed(0) + '" fill="currentColor">' +
        '<path d="' + svgPath + '"/></svg>';
      ambientLayer.appendChild(span);
    }
  }

  /* ---------------------------------------------------------
     HiDPI Canvas Setup & Unified 60/120Hz Particle Engine
     --------------------------------------------------------- */
  const dustParticles = [];
  const confettiParticles = [];
  const sparkleParticles = [];
  let rafId = null;
  let lastFrame = 0;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = viewW + 'px';
    canvas.style.height = viewH + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resizeCanvas, { passive: true });
  resizeCanvas();

  function ensureLoop() {
    if (rafId !== null) return;
    lastFrame = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function drawSparkle(c, x, y, size, rotation, color, alpha) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.globalAlpha = alpha;
    c.fillStyle = color;
    const outer = size * 0.55;
    const inner = size * 0.14;
    c.beginPath();
    c.moveTo(0, -outer);
    c.quadraticCurveTo(inner, -inner, outer, 0);
    c.quadraticCurveTo(inner, inner, 0, outer);
    c.quadraticCurveTo(-inner, inner, -outer, 0);
    c.quadraticCurveTo(-inner, -inner, 0, -outer);
    c.closePath();
    c.fill();
    c.restore();
  }

  function tick(now) {
    // Clamp dt so tab switches never explode physics
    const dtMs = Math.min(now - lastFrame, 42);
    const dt = dtMs / 16.6667; // normalize to 60fps units
    lastFrame = now;

    ctx.clearRect(0, 0, viewW, viewH);

    // 1. Update & draw dust particles
    for (let i = dustParticles.length - 1; i >= 0; i--) {
      const p = dustParticles[i];
      if (now < p.startAt) continue;

      p.age += dtMs;
      if (p.age >= p.maxLife) {
        dustParticles.splice(i, 1);
        continue;
      }

      const t = p.age / p.maxLife;
      p.x += (p.vx + Math.sin(p.phase + t * 7.2) * 0.45) * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.985, dt);
      p.vy -= 0.018 * dt;

      const alpha = Math.pow(1 - t, 1.35) * 0.92;
      const radius = Math.max(0.5, p.size * (1 - t * 0.48));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Update & draw burst sparkles
    for (let i = sparkleParticles.length - 1; i >= 0; i--) {
      const s = sparkleParticles[i];
      s.age += dtMs;
      if (s.age >= s.maxLife) {
        sparkleParticles.splice(i, 1);
        continue;
      }
      const t = s.age / s.maxLife;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.pow(0.94, dt);
      s.vy *= Math.pow(0.94, dt);
      s.rot += s.vRot * dt;
      // Twinkle shimmer envelope
      const twinkle = 0.68 + 0.32 * Math.sin(s.phase + t * 14);
      const alpha = (t < 0.14 ? t / 0.14 : Math.pow(1 - (t - 0.14) / 0.86, 1.35)) * twinkle;
      const scale = s.size * (t < 0.25 ? 0.55 + (t / 0.25) * 0.65 : 1.2 - (t - 0.25) * 0.8);
      drawSparkle(ctx, s.x, s.y, scale, s.rot, s.color, alpha);
    }

    // 3. Update & draw celebration confetti
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.age += dtMs;
      p.vx *= Math.pow(p.drag, dt);
      p.vy = p.vy * Math.pow(p.drag, dt) + p.gravity * dt;
      p.x += (p.vx + Math.sin(p.swayPhase + p.age * 0.005) * p.swayAmp) * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      p.tilt += p.vTilt * dt;

      if (p.y > viewH + 40 || p.age > p.maxLife) {
        confettiParticles.splice(i, 1);
        continue;
      }

      const fade = p.age > p.maxLife * 0.72
        ? Math.max(0, 1 - (p.age - p.maxLife * 0.72) / (p.maxLife * 0.28))
        : 1;

      if (p.shape === 'sparkle') {
        const twinkle = 0.72 + 0.28 * Math.sin(p.swayPhase + p.age * 0.015);
        drawSparkle(ctx, p.x, p.y, p.size * 1.75, p.rot * 0.5, p.color, fade * twinkle);
      } else if (p.shape === 'circle') {
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.46, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.globalAlpha = fade;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size * 0.28, p.size, p.size * 0.56);
        ctx.restore();
      }
    }

    if (dustParticles.length > 0 || sparkleParticles.length > 0 || confettiParticles.length > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, viewW, viewH);
      rafId = null;
    }
  }

  /* ---------------------------------------------------------
     Sparkle Burst Helper (for seal & cat taps!)
     --------------------------------------------------------- */
  function burstSparkles(x, y, count) {
    if (prefersReducedMotion) return;
    const colors = ['#FDE047', '#FFFFFF', '#EC608B', '#FFB1C3', '#F59E0B', '#FFD9E0'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 1.9 + Math.random() * 3.4;
      sparkleParticles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        size: 11 + Math.random() * 13,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.08,
        phase: Math.random() * Math.PI * 2,
        age: 0,
        maxLife: 650 + Math.random() * 480
      });
    }
    ensureLoop();
  }

  /* ---------------------------------------------------------
     Stage 1: Smooth Envelope Opening Choreography
     --------------------------------------------------------- */
  function openEnvelope() {
    if (envelopeOpened) return;
    envelopeOpened = true;
    haptic([14, 24, 18]);

    const sealRect = envelopeTrigger.querySelector('.wax-seal').getBoundingClientRect();
    burstSparkles(sealRect.left + sealRect.width / 2, sealRect.top + sealRect.height / 2, 14);

    envelopeTrigger.classList.add('is-opened');

    // Drop flap behind rising letter right as flap flips past edge-on (~90deg)
    setTimeout(function () {
      envelopeTrigger.classList.add('flap-behind');
    }, 340);

    // Smooth cross-fade into Stage 2
    setTimeout(function () {
      envelopeSection.classList.add('is-exiting');
    }, 760);

    setTimeout(function () {
      envelopeSection.classList.add('is-hidden');
      envelopeSection.classList.remove('is-exiting');
      letterSection.classList.remove('is-hidden');
      letterSection.setAttribute('aria-hidden', 'false');
      // Force reflow so staggered CSS reveal starts cleanly
      void letterSection.offsetWidth;
      letterSection.classList.add('is-visible');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 1080);
  }

  if (envelopeTrigger) {
    envelopeTrigger.addEventListener('click', openEnvelope);
  }

  /* ---------------------------------------------------------
     Cute Interactive Cat Boop (tap either cat for sparkles!)
     --------------------------------------------------------- */
  function attachCatBoop(el) {
    if (!el) return;
    function boop(e) {
      el.classList.remove('is-booped');
      void el.offsetWidth;
      el.classList.add('is-booped');
      haptic(10);

      const rect = el.getBoundingClientRect();
      const cx = (e && typeof e.clientX === 'number' && e.clientX > 0)
        ? e.clientX
        : rect.left + rect.width / 2;
      const cy = (e && typeof e.clientY === 'number' && e.clientY > 0)
        ? e.clientY
        : rect.top + rect.height / 2;
      burstSparkles(cx, cy, 10);
    }

    el.addEventListener('click', boop);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        boop(e);
      }
    });
  }

  attachCatBoop(catRose);
  attachCatBoop(catCrying);

  /* ---------------------------------------------------------
     Dusty Right-to-Left Disintegration ("I will think about it")
     --------------------------------------------------------- */
  function spawnDust(rect) {
    const dustColors = ['#FFFFFF', '#FFECEF', '#FFD9E0', '#FFB1C3', '#DDBFC4', '#8A7176'];
    const now = performance.now();
    const wipeDuration = 680;
    const count = viewW < 600 ? 120 : 155;

    for (let i = 0; i < count; i++) {
      const px = rect.left + Math.random() * rect.width;
      const py = rect.top + Math.random() * rect.height;
      const rightToLeft = (rect.right - px) / Math.max(1, rect.width);

      dustParticles.push({
        x: px,
        y: py,
        vx: -(0.75 + Math.random() * 2.1),
        vy: -(0.5 + Math.random() * 1.65),
        size: 1.5 + Math.random() * 3.4,
        color: dustColors[Math.floor(Math.random() * dustColors.length)],
        startAt: now + rightToLeft * wipeDuration * 0.85,
        age: 0,
        maxLife: 620 + Math.random() * 480,
        phase: Math.random() * Math.PI * 2
      });
    }
    ensureLoop();
  }

  function disintegrateThinkButton(e) {
    if (!btnThink || thinkDisintegrated) return;
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    thinkDisintegrated = true;
    haptic([12, 18, 10]);

    btnThink.disabled = true;
    btnThink.classList.add('is-crumbling');

    const rect = btnThink.getBoundingClientRect();
    if (!prefersReducedMotion) {
      spawnDust(rect);
    }

    // Smooth right-to-left wipe using GPU clip-path + opacity
    btnThink.style.clipPath = 'inset(0 0% 0 0 round 999px)';
    btnThink.style.transition = 'clip-path 680ms cubic-bezier(0.35, 0, 0.7, 1), opacity 680ms ease-out';
    void btnThink.offsetWidth;
    btnThink.style.clipPath = 'inset(0 100% 0 0 round 999px)';
    btnThink.style.opacity = '0.15';

    // Smoothly collapse vertical space so primary button centers softly
    setTimeout(function () {
      thinkSlot.classList.add('is-collapsed');
      if (thinkHint) {
        thinkHint.classList.remove('is-hidden');
        void thinkHint.offsetWidth;
        thinkHint.classList.add('is-shown');
      }
    }, 520);

    setTimeout(function () {
      btnThink.classList.add('is-hidden');
    }, 980);
  }

  if (btnThink) {
    btnThink.addEventListener('click', disintegrateThinkButton);
  }

  /* ---------------------------------------------------------
     Celebration Confetti Burst ("Okay, I forgive you")
     --------------------------------------------------------- */
  function launchSideConfetti(scale) {
    if (prefersReducedMotion) return;
    const colors = ['#FFECEF', '#FFD9E0', '#FFB1C3', '#EC608B', '#A82B57', '#FFF8F7', '#FDE68A'];
    const isSmall = viewW < 600;
    const perSide = Math.round((isSmall ? 48 : 72) * (scale || 1));

    const origins = [
      { x: 16, y: viewH - 18, angleMin: -Math.PI * 0.44, angleMax: -Math.PI * 0.16 },
      { x: viewW - 16, y: viewH - 18, angleMin: -Math.PI * 0.84, angleMax: -Math.PI * 0.56 }
    ];

    const speedBase = isSmall ? 8.5 : 11.5;
    const speedVar = isSmall ? 8.5 : 11;

    origins.forEach(function (origin) {
      for (let i = 0; i < perSide; i++) {
        const angle = origin.angleMin + Math.random() * (origin.angleMax - origin.angleMin);
        const speed = speedBase + Math.random() * speedVar;
        const r = Math.random();
        const shape = r < 0.3 ? 'sparkle' : r < 0.5 ? 'circle' : 'rect';

        confettiParticles.push({
          x: origin.x,
          y: origin.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - Math.random() * 4.5,
          size: 6 + Math.random() * 6.5,
          color: colors[Math.floor(Math.random() * colors.length)],
          shape: shape,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          tilt: Math.random() * Math.PI,
          vTilt: 0.08 + Math.random() * 0.14,
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: 0.35 + Math.random() * 0.65,
          gravity: isSmall ? 0.24 : 0.28,
          drag: 0.985,
          age: 0,
          maxLife: 3200 + Math.random() * 1400
        });
      }
    });

    ensureLoop();
  }

  function celebrate() {
    if (celebrated) return;
    celebrated = true;
    haptic([20, 40, 20, 40, 35]);

    responseOptions.classList.add('is-leaving');
    letterSection.classList.add('is-celebrating');

    if (catCryingCaption) {
      catCryingCaption.style.opacity = '0';
      setTimeout(function () {
        catCryingCaption.textContent = 'yay, thank you!';
        catCryingCaption.style.opacity = '1';
      }, 220);
    }

    setTimeout(function () {
      responseOptions.classList.add('is-hidden');
      celebrationBanner.classList.remove('is-hidden');
      void celebrationBanner.offsetWidth;
      celebrationBanner.classList.add('celebration-pop');
      celebrationBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 260);

    launchSideConfetti(1);
    // Joyful second mini burst shortly after
    setTimeout(function () {
      launchSideConfetti(0.55);
    }, 460);
  }

  if (btnForgive) {
    btnForgive.addEventListener('click', celebrate);
  }

  /* ---------------------------------------------------------
     Replay Envelope Flow
     --------------------------------------------------------- */
  function replayFlow() {
    haptic(12);
    envelopeOpened = false;
    thinkDisintegrated = false;
    celebrated = false;

    letterSection.classList.remove('is-visible', 'is-celebrating');
    letterSection.classList.add('is-hidden');
    letterSection.setAttribute('aria-hidden', 'true');

    celebrationBanner.classList.add('is-hidden');
    celebrationBanner.classList.remove('celebration-pop');

    responseOptions.classList.remove('is-hidden', 'is-leaving');
    if (btnThink) {
      btnThink.classList.remove('is-hidden', 'is-crumbling');
      btnThink.disabled = false;
      btnThink.style.clipPath = '';
      btnThink.style.transition = '';
      btnThink.style.opacity = '';
    }
    thinkSlot.classList.remove('is-collapsed');
    if (thinkHint) {
      thinkHint.classList.add('is-hidden');
      thinkHint.classList.remove('is-shown');
    }
    if (catCryingCaption) {
      catCryingCaption.textContent = 'please forgive me';
      catCryingCaption.style.opacity = '1';
    }

    envelopeTrigger.classList.remove('is-opened', 'flap-behind');
    envelopeSection.classList.remove('is-hidden', 'is-exiting');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (btnReplay) {
    btnReplay.addEventListener('click', replayFlow);
  }

  // Initialize ambient twinkling sparkles
  spawnAmbientSparkles();
})();
