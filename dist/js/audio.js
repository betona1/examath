/* 수리 마을 — 효과음 (WebAudio 합성, 외부 파일 없음) */
window.SM = window.SM || {};
SM.audio = (function () {
  let ctx = null;
  let musicTimer = null, musicStep = 0;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* 무음 폴백 */ }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, t0, dur, type, peak, slideTo) {
    const c = ensure(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(peak || 0.25, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.1);
  }

  function noise(t0, dur, peak) {
    const c = ensure(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2200;
    const g = c.createGain(); g.gain.value = peak || 0.2;
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start(t0);
  }

  return {
    init: ensure,
    /* 블록 하나 빼기/더하기 */
    pop() { const c = ensure(); if (!c) return; tone(500, c.currentTime, 0.12, 'sine', 0.25, 900); },
    /* 십 막대 쪼개기 "쨍그랑" */
    crash() {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      noise(t, 0.35, 0.22);
      tone(1300, t, 0.3, 'triangle', 0.14, 320);
    },
    /* 정답 */
    good() {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.2, 'sine', 0.2));
    },
    /* 오답(부드럽게, 무벌칙) */
    bad() { const c = ensure(); if (!c) return; tone(230, c.currentTime, 0.25, 'sine', 0.18, 165); },
    /* 스테이지 클리어 팡파르 */
    fanfare() {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * 0.12, 0.28, 'triangle', 0.2));
    },
    /* 버튼 클릭 */
    click() { const c = ensure(); if (!c) return; tone(820, c.currentTime, 0.05, 'square', 0.06); },
    /* 냠! (먹이 먹기) */
    chomp() {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      tone(340, t, 0.09, 'square', 0.12, 180);
      tone(300, t + 0.09, 0.1, 'square', 0.1, 150);
    },
    /* 꺼억~ (배부름) */
    burp() { const c = ensure(); if (!c) return; tone(230, c.currentTime, 0.4, 'triangle', 0.22, 85); },
    /* 콤보! */
    combo() {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      tone(700, t, 0.1, 'square', 0.12);
      tone(1050, t + 0.08, 0.16, 'square', 0.14);
    },
    /* 추락~ (계단에서 떨어짐, 우스꽝스럽게) */
    fall() { const c = ensure(); if (!c) return; tone(700, c.currentTime, 0.55, 'sawtooth', 0.11, 90); },
    /* 쿵 (과일이 바닥에 떨어져 깨짐) */
    thud() { const c = ensure(); if (!c) return; tone(95, c.currentTime, 0.2, 'sine', 0.22, 50); noise(c.currentTime, 0.06, 0.1); },
    /* 휙~ (헛스윙: 바람 소리만) */
    swish() {
      const c = ensure(); if (!c) return;
      noise(c.currentTime, 0.12, 0.14);
      tone(1200, c.currentTime, 0.12, 'sine', 0.04, 500);
    },
    /* 싹둑! (칼질: 휙 + 과즙 촥) */
    slice() {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      noise(t, 0.09, 0.22);
      tone(950, t, 0.1, 'sawtooth', 0.07, 260);
      tone(170, t + 0.02, 0.12, 'sine', 0.16, 85);
    },
    /* 변신~! */
    transform() {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      tone(300, t, 0.5, 'sawtooth', 0.1, 1300);
      [880, 1109, 1319, 1760].forEach((f, i) => tone(f, t + 0.35 + i * 0.09, 0.22, 'sine', 0.16));
    },
    /* ---- 배경 음악 (리듬 탭용 신나는 칩튠 루프) ---- */
    startMusic() {
      const c = ensure(); if (!c || musicTimer) return;
      const bpm = 112, step = 60 / bpm / 2; /* 8분음표 */
      const bass = [131, 0, 98, 0, 110, 0, 98, 0];
      const mel = [523, 587, 659, 0, 784, 659, 587, 523, 494, 523, 587, 0, 659, 587, 523, 494];
      musicStep = 0;
      musicTimer = setInterval(() => {
        const t = c.currentTime + 0.02;
        const s = musicStep;
        if (s % 2 === 0) { /* 박자(비트) */
          tone(72, t, 0.11, 'sine', 0.22, 46);
          SM.audio.lastBeat = performance.now();
          if (SM.audio.onBeat) SM.audio.onBeat(s / 2);
        } else {
          noise(t, 0.03, 0.05);
        }
        const b = bass[s % 8];
        if (b) tone(b, t, step * 0.9, 'triangle', 0.11);
        const m = mel[s % 16];
        if (m) tone(m, t, step * 0.75, 'square', 0.05);
        musicStep++;
      }, step * 1000);
      SM.audio.beatMs = step * 2 * 1000;
    },
    stopMusic() {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
      SM.audio.onBeat = null;
    },
    /* 긴장감 배경음악 (빠른 마이너 칩튠 — 과일 싹둑용) */
    startTense() {
      const c = ensure(); if (!c || musicTimer) return;
      const bpm = 138, step = 60 / bpm / 2;
      const bass = [110, 110, 0, 110, 87, 0, 98, 104];
      const arp = [220, 262, 330, 262, 208, 262, 311, 262, 196, 247, 294, 247, 220, 262, 330, 392];
      musicStep = 0;
      musicTimer = setInterval(() => {
        const t = c.currentTime + 0.02;
        const s = musicStep;
        if (s % 2 === 0) tone(65, t, 0.1, 'sine', 0.24, 42); /* 킥 */
        if (s % 8 === 4) noise(t, 0.09, 0.14);               /* 스네어 */
        if (s % 2 === 1) noise(t, 0.025, 0.05);              /* 햇 */
        const b = bass[s % 8];
        if (b) tone(b, t, step * 0.85, 'sawtooth', 0.09);
        const m = arp[s % 16];
        if (m) tone(m, t, step * 0.7, 'square', 0.045);
        musicStep++;
      }, step * 1000);
    },
    /* 콤보 콜아웃! (DOUBLE / TRIPLE — 크고 멋지게) */
    callout(n) {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      noise(t, 0.12, 0.3);
      tone(70, t, 0.16, 'sine', 0.3, 45);
      const root = n >= 3 ? 392 : 330;
      [root, root * 1.26, root * 1.5, root * 2].forEach((f, i) =>
        tone(f, t + 0.05 + i * 0.05, 0.34, 'sawtooth', 0.12));
    },
  };
})();

/* 진동 피드백 (지원 기기에서만) */
SM.buzz = function (pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* 미지원 */ }
};

/* 모바일: 첫 터치에서 오디오 잠금 해제 */
document.addEventListener('pointerdown', function () { SM.audio.init(); });
