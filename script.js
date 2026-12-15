(() => {
  'use strict';

  let currentLang = 'hi';
  let currentPage = 0;
  let isPlaying = false;
  let useSynthFallback = false;
  let audioCtx = null;
  let synthTimer = null;
  let droneNodes = [];

  const pages = Array.from(document.querySelectorAll('.event-page'));
  const storyPills = Array.from(document.querySelectorAll('.story-pill'));
  const doorScene = document.getElementById('door-scene');
  const openDoorBtn = document.getElementById('open-door-btn');
  const pagesDeck = document.getElementById('pages-deck');
  const appHeader = document.getElementById('app-header');
  const bottomNav = document.getElementById('bottom-nav');
  const prevBtn = document.getElementById('prev-page-btn');
  const nextBtn = document.getElementById('next-page-btn');
  const pageIndicator = document.getElementById('page-indicator');
  const langToggle = document.getElementById('lang-toggle');
  const musicToggle = document.getElementById('music-toggle');
  const mantraAudio = document.getElementById('mantra-audio');

  // ==================== 1. USE TRANSPARENT CUTOUTS WHEN PRESENT ====================
  document.querySelectorAll('img[data-cutout]').forEach((img) => {
    const cutoutPath = img.getAttribute('data-cutout');
    const probe = new Image();
    probe.onload = () => {
      img.src = cutoutPath;
    };
    probe.src = cutoutPath;
  });

  // ==================== 2. PERSONALIZED GUEST GREETING ====================
  const params = new URLSearchParams(window.location.search);
  const guestName = params.get('guest')?.trim();
  if (guestName) {
    document.getElementById('personalized-welcome').classList.remove('hidden');
    document.getElementById('guest-greeting-text').textContent = `✨ स्नेही ${guestName} ✨`;
    const heroGuest = document.getElementById('hero-guest-line');
    heroGuest.dataset.hi = `स्नेही ${guestName},`;
    heroGuest.dataset.en = `Dear ${guestName},`;
    heroGuest.textContent = `स्नेही ${guestName},`;
  }

  // ==================== 3. THEME-MATCHED FLOATING PETALS ====================
  const canvas = document.getElementById('fx-canvas');
  const ctx2d = canvas.getContext('2d');
  let particles = [];
  let fxRunning = false;

  const themePalettes = {
    'theme-home': ['#ffe799', '#d4af37', '#f4a261'],
    'theme-dadi': ['#fff1b8', '#f59e0b', '#fbbf24'],
    'theme-mata': ['#ff4d4d', '#ffd166', '#ff9f1c'],
    'theme-ganesh': ['#ff9f1c', '#ff5400', '#ffd166'],
    'theme-haldi': ['#fde047', '#facc15', '#fb923c'],
    'theme-mehndi': ['#34d399', '#10b981', '#f472b6'],
    'theme-sangeet': ['#c084fc', '#ffd166', '#38bdf8'],
    'theme-baraat': ['#ffe799', '#d4af37', '#ff6b6b']
  };

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function makeParticle(yStart = -20) {
    const theme = pages[currentPage]?.dataset.theme || 'theme-home';
    const palette = themePalettes[theme] || themePalettes['theme-home'];
    return {
      x: Math.random() * canvas.width,
      y: yStart,
      size: 5 + Math.random() * 5,
      vx: (Math.random() - 0.5) * 1.0,
      vy: 1.0 + Math.random() * 1.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.04,
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: 0.78
    };
  }

  function startFx() {
    if (fxRunning) return;
    fxRunning = true;
    for (let i = 0; i < 20; i++) {
      particles.push(makeParticle(Math.random() * canvas.height));
    }
    const loop = () => {
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(p.y * 0.015) * 0.35;
        p.y += p.vy;
        p.rot += p.vRot;

        ctx2d.save();
        ctx2d.translate(p.x, p.y);
        ctx2d.rotate(p.rot);
        ctx2d.globalAlpha = p.alpha;
        ctx2d.fillStyle = p.color;
        ctx2d.beginPath();
        ctx2d.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.restore();

        if (p.y > canvas.height + 24) {
          particles[i] = makeParticle(-20);
        }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // ==================== 4. MULTI-PAGE NAVIGATION + SWIPE ====================
  function goToPage(index) {
    const clamped = Math.max(0, Math.min(pages.length - 1, index));
    currentPage = clamped;

    pages.forEach((p, idx) => {
      p.classList.toggle('active', idx === clamped);
      if (idx === clamped) p.scrollTop = 0;
    });

    storyPills.forEach((pill, idx) => {
      pill.classList.toggle('active', idx === clamped);
      if (idx === clamped) {
        pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    document.body.className = pages[clamped].dataset.theme || 'theme-home';
    pageIndicator.textContent = `${clamped + 1} / ${pages.length}`;
    prevBtn.disabled = clamped === 0;
    nextBtn.disabled = clamped === pages.length - 1;
  }

  storyPills.forEach((pill) => {
    pill.addEventListener('click', () => goToPage(Number(pill.dataset.target)));
  });
  prevBtn.addEventListener('click', () => goToPage(currentPage - 1));
  nextBtn.addEventListener('click', () => goToPage(currentPage + 1));

  let touchStartX = 0;
  let touchStartY = 0;
  pagesDeck.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
  }, { passive: true });

  pagesDeck.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].screenX - touchStartX;
    const dy = e.changedTouches[0].screenY - touchStartY;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) goToPage(currentPage + 1);
      else goToPage(currentPage - 1);
    }
  }, { passive: true });

  // ==================== 5. VAKRATUNDA MAHAKAYA AUDIO ====================
  function playBell(ctx, time, freq = 523.25) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(0.12, time + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 2.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 2.7);
  }

  function startSynthMantra() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    stopSynthMantra();
    [130.81, 196.0, 261.63].forEach((f, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      gain.gain.value = idx === 0 ? 0.032 : 0.02;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      droneNodes.push(osc);
    });

    const melody = [261.63, 293.66, 329.63, 392.0, 329.63, 293.66, 261.63, 392.0, 440.0, 392.0, 329.63, 261.63];
    let step = 0;
    playBell(audioCtx, audioCtx.currentTime);

    const tick = () => {
      if (!isPlaying) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(melody[step % melody.length], now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 1.15);
      step++;
      synthTimer = setTimeout(tick, 950);
    };
    tick();
  }

  function stopSynthMantra() {
    if (synthTimer) { clearTimeout(synthTimer); synthTimer = null; }
    droneNodes.forEach((osc) => { try { osc.stop(); } catch (_) {} });
    droneNodes = [];
  }

  async function startMusic() {
    if (!mantraAudio) return;
    try {
      mantraAudio.volume = 0.75;
      await mantraAudio.play();
      isPlaying = true;
      musicToggle.classList.add('playing');
    } catch (err) {
      if (err && err.name === 'NotAllowedError') {
        isPlaying = false;
        musicToggle.classList.remove('playing');
      } else if (!useSynthFallback) {
        useSynthFallback = true;
        isPlaying = true;
        musicToggle.classList.add('playing');
        startSynthMantra();
      }
    }
  }

  function stopMusic() {
    isPlaying = false;
    musicToggle.classList.remove('playing');
    if (mantraAudio && !mantraAudio.paused) mantraAudio.pause();
    stopSynthMantra();
  }

  musicToggle.addEventListener('click', () => {
    if (isPlaying) stopMusic();
    else startMusic();
  });

  // Try immediate autoplay on site open; if browser blocks unmuted autoplay,
  // start instantly on the very first tap/click anywhere on the screen.
  startMusic();
  const unlockAudioOnFirstTap = () => {
    if (!isPlaying) startMusic();
    document.removeEventListener('pointerdown', unlockAudioOnFirstTap);
    document.removeEventListener('touchstart', unlockAudioOnFirstTap);
  };
  document.addEventListener('pointerdown', unlockAudioOnFirstTap, { passive: true });
  document.addEventListener('touchstart', unlockAudioOnFirstTap, { passive: true });

  // ==================== 6. 3D TEMPLE DOOR ENTRANCE ====================
  openDoorBtn.addEventListener('click', () => {
    doorScene.classList.add('opened');
    startMusic();

    setTimeout(() => {
      doorScene.classList.add('dismiss');
      pagesDeck.classList.remove('hidden-main');
      appHeader.classList.add('visible');
      bottomNav.classList.add('visible');
      appHeader.setAttribute('aria-hidden', 'false');
      bottomNav.setAttribute('aria-hidden', 'false');
      startFx();
    }, 1150);

    setTimeout(() => {
      doorScene.style.display = 'none';
    }, 2050);
  });

  // ==================== 7. LANGUAGE TOGGLE ====================
  langToggle.addEventListener('click', () => {
    currentLang = currentLang === 'hi' ? 'en' : 'hi';
    document.documentElement.lang = currentLang;
    langToggle.textContent = currentLang === 'hi' ? 'EN' : 'हिं';
    document.querySelectorAll('[data-hi][data-en]').forEach((el) => {
      el.innerHTML = el.dataset[currentLang];
    });
  });

  // ==================== 8. LIVE COUNTDOWN ====================
  const weddingTime = new Date('2027-01-29T20:00:00+05:30').getTime();
  function updateCountdown() {
    const diff = Math.max(0, weddingTime - Date.now());
    document.getElementById('cd-days').textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
    document.getElementById('cd-hours').textContent = String(Math.floor((diff / 3600000) % 24)).padStart(2, '0');
    document.getElementById('cd-mins').textContent = String(Math.floor((diff / 60000) % 60)).padStart(2, '0');
    document.getElementById('cd-secs').textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  // ==================== 9. GUEST LINK MODAL ====================
  const shareModal = document.getElementById('share-modal');
  const customInput = document.getElementById('custom-guest-input');
  const outputInput = document.getElementById('generated-link-output');
  const waCustom = document.getElementById('wa-share-custom');
  const copyBtn = document.getElementById('copy-link-btn');

  function updateLink() {
    const base = window.location.origin + window.location.pathname;
    const val = customInput.value.trim();
    const url = val ? `${base}?guest=${encodeURIComponent(val)}` : base;
    outputInput.value = url;
    const txt = val
      ? `🙏 *स्नेह निमंत्रण — ${val}*\n*चि. निखिल (प्रियांश)* संग *सौ.कां. मानसी (आयुषी)* के शुभ विवाह (27–29 जनवरी 2027, उज्जैन) का डिजिटल कार्ड देखें 👇\n${url}`
      : `🙏 *शुभ विवाह निमंत्रण — निखिल संग मानसी*\nडिजिटल कार्ड देखें 👇\n${url}`;
    waCustom.href = `https://wa.me/?text=${encodeURIComponent(txt)}`;
  }

  document.getElementById('share-link-btn').addEventListener('click', () => {
    shareModal.classList.remove('hidden');
    updateLink();
  });
  document.getElementById('modal-close').addEventListener('click', () => shareModal.classList.add('hidden'));
  document.getElementById('modal-backdrop').addEventListener('click', () => shareModal.classList.add('hidden'));
  customInput.addEventListener('input', updateLink);
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(outputInput.value);
      copyBtn.textContent = '✓';
      setTimeout(() => { copyBtn.textContent = currentLang === 'hi' ? 'कॉपी' : 'Copy'; }, 1500);
    } catch (_) {
      outputInput.select();
    }
  });
})();
