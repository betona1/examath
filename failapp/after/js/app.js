/* app.js — examath AFTER
 * 화면 라우터 + 레슨 루프.
 * 핵심 루프: 홈 → 시작 → 문제(블록 조작 → 답 고르기) → 피드백(무벌칙) → 완료
 */
(() => {
  'use strict';

  const AMIGO = '🦊';
  const LESSON_LEN = 5;
  const PRAISE = ['잘했어요! 🌟', '좋아요! 👍', '최고예요! 🎉', '훌륭해요! ✨', '딱 맞아요! 💚', '멋져요! 🌈'];

  const $ = (sel, el = document) => el.querySelector(sel);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  /* ---------- gentle sound (무위협) ---------- */
  const Sound = (() => {
    let ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    function tone(f, d, type = 'sine', g = 0.05) {
      if (!AC) return;
      try {
        ctx = ctx || new AC();
        const o = ctx.createOscillator(), ga = ctx.createGain();
        o.type = type; o.frequency.value = f; ga.gain.value = g;
        o.connect(ga); ga.connect(ctx.destination); o.start();
        ga.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d);
        o.stop(ctx.currentTime + d);
      } catch (e) {}
    }
    return (kind) => {
      if (kind === 'tap') tone(520, 0.08);
      else if (kind === 'crack') { tone(300, 0.12, 'triangle'); setTimeout(() => tone(700, 0.12), 55); }
      else if (kind === 'correct') { tone(660, 0.12); setTimeout(() => tone(880, 0.2), 110); }
      else if (kind === 'wrong') tone(300, 0.22, 'sine', 0.04); // 낮고 부드럽게 — 벌 아님
    };
  })();

  /* ---------- router ---------- */
  const screens = {};
  function go(name) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[name].classList.add('active');
  }

  /* ---------- home ---------- */
  function renderHome() {
    const s = Store.get();
    const now = Store.currentWorld();
    $('#hx-xp').textContent = s.xp;
    $('#hx-streak').textContent = s.streakDays;

    const path = $('#home-path');
    path.innerHTML = '';
    for (let w = 1; w <= 3; w++) {
      const meta = Problems.WORLDS[w];
      const unlocked = Store.isUnlocked(w);
      const done = Store.isDone(w);
      const isNow = w === now && unlocked && !done;

      const node = document.createElement('button');
      node.className = 'node' + (done ? ' done' : '') + (isNow ? ' now' : '') + (!unlocked ? ' locked' : '');
      node.disabled = !unlocked;
      node.innerHTML = done ? '✓' : (!unlocked ? '🔒' : '★');
      node.addEventListener('click', () => startLesson(w));

      const wrap = document.createElement('div');
      wrap.className = 'node-row';
      const label = document.createElement('div');
      label.className = 'node-label' + (isNow ? ' hot' : '');
      label.innerHTML = `<b>WORLD ${w} · ${meta.title}</b><span>${meta.sub} · ${meta.badge}</span>`;
      wrap.append(node, label);
      path.appendChild(wrap);
    }
  }

  /* ---------- lesson state ---------- */
  let L = null;

  function startLesson(world) {
    Store.touchStreak();
    const queue = [];
    let prev = null;
    for (let i = 0; i < LESSON_LEN; i++) {
      const p = Problems.make(world, prev);
      prev = p.key;
      queue.push(p);
    }
    L = { world, queue, idx: 0, total: LESSON_LEN, correct: 0, answered: 0,
          xp: 0, start: Date.now(), curBlocks: null };

    const meta = Problems.WORLDS[world];
    $('#start-world').textContent = `WORLD ${world} · ${meta.title}`;
    $('#start-sub').textContent = `${meta.sub} · ${meta.badge}`;
    $('#start-meta').textContent = `블록으로 배우기 · 문제 ${LESSON_LEN}개`;
    go('start');
  }

  /* ---------- play ---------- */
  function playNext() {
    if (!L.queue.length) return showDone();
    const p = L.queue[0];                // 항상 맨 앞을 푼다
    L.cur = p;

    // reset play UI
    $('#feedback').className = 'feedback';
    $('#feedback').innerHTML = '';
    $('#answerbar').innerHTML = '';
    $('#answerbar').classList.remove('show');
    $('#instruct-slot').style.display = '';

    // progress = 통과한 문제 수 / 목표 (단조 증가)
    $('#play-prog').style.width = clamp(L.correct / L.total * 100, 4, 100) + '%';
    $('#play-energy').textContent = '⚡ 5';

    say('이 블록으로 계산해 볼까?');
    // 수식: a − b = ?
    $('#eq').innerHTML =
      `<span class="big num">${p.a}</span><span class="op">−</span>` +
      `<span class="big num">${p.b}</span><span class="op">=</span>` +
      `<span class="big num q" id="eq-ans">?</span>`;

    if (L.curBlocks) L.curBlocks.destroy();
    L.curBlocks = Blocks.mount($('#blocks'), p, {
      sound: Sound,
      onReady: (answerFromBlocks) => askAnswer(p, answerFromBlocks),
    });
    go('play');
  }

  function say(t) { $('#say').textContent = t; }

  // 블록 조작 끝 → "그래서 답은?" MCQ
  function askAnswer(p, blocksAnswer) {
    $('#instruct-slot').style.display = 'none';
    say('그래서 답은 몇 개일까?');
    const bar = $('#answerbar');
    bar.innerHTML = '';
    Problems.choices(p.answer).forEach(v => {
      const b = document.createElement('button');
      b.className = 'choice num';
      b.textContent = v;
      b.addEventListener('click', () => evaluate(p, v, b), { once: true });
      bar.appendChild(b);
    });
    requestAnimationFrame(() => bar.classList.add('show'));
  }

  function evaluate(p, picked, btn) {
    // 한 번 고르면 나머지 잠금
    $('#answerbar').querySelectorAll('.choice').forEach(c => c.disabled = true);
    L.answered++;
    $('#eq-ans').textContent = p.answer;
    $('#eq-ans').classList.remove('q');

    if (picked === p.answer) {
      btn.classList.add('ok');
      L.correct++;
      const xp = 4;
      L.xp += xp; Store.addXp(xp);
      Sound('correct');
      L.queue.shift();                       // 이 문제 통과
      feedback(true, p);
    } else {
      btn.classList.add('no');
      Sound('wrong');
      // 무벌칙: 정답 강조 + 뒤에 재출제(1회)
      $('#answerbar').querySelectorAll('.choice').forEach(c => {
        if (+c.textContent === p.answer) c.classList.add('reveal');
      });
      L.queue.shift();
      if (!p.requeued) { p.requeued = true; L.queue.push(p); } // 딱 한 번 다시
      feedback(false, p);
    }
  }

  function feedback(ok, p) {
    const el = $('#feedback');
    if (ok) {
      const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
      const why = (p.a % 10) < (p.b % 10)
        ? '십모형을 쪼개서 낱개로 바꿨어요.'
        : '차근차근 잘 뺐어요.';
      el.className = 'feedback ok show';
      el.innerHTML =
        `<div class="ttl">🌟 ${praise}</div>` +
        `<div class="sub">${why}</div>` +
        `<button class="cta" id="fb-next">계속</button>`;
    } else {
      el.className = 'feedback no show';
      el.innerHTML =
        `<div class="ttl">💗 정답은 ${p.answer}예요</div>` +
        `<div class="sub">괜찮아요 — 이 문제는 조금 뒤에 다시 나와요.</div>` +
        `<button class="cta" id="fb-next">계속</button>`;
    }
    $('#fb-next').addEventListener('click', playNext, { once: true });
  }

  /* ---------- done ---------- */
  function showDone() {
    Store.completeWorld(L.world);
    const acc = L.answered ? Math.round(L.correct / L.answered * 100) : 100;
    const secs = Math.round((Date.now() - L.start) / 1000);
    const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');

    $('#done-xp').textContent = '+' + L.xp;
    $('#done-acc').textContent = acc + '%';
    $('#done-time').textContent = `${mm}:${ss}`;
    // 항상 긍정 프레이밍
    $('#done-note').textContent = acc >= 80 ? '오늘도 한 걸음 컸어요 🌱' : '블록이 도와줬죠? 계속 크는 중이에요 🌱';
    go('done');
  }

  /* ---------- wire up ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    ['home', 'start', 'play', 'done'].forEach(n => screens[n] = $('#screen-' + n));

    $('#start-go').addEventListener('click', playNext);
    $('#start-back').addEventListener('click', () => { renderHome(); go('home'); });
    $('#done-home').addEventListener('click', () => { renderHome(); go('home'); });
    $('#play-quit').addEventListener('click', () => { renderHome(); go('home'); });
    $('#reset').addEventListener('click', () => {
      if (confirm('진행 상황을 처음부터 다시 시작할까요?')) { Store.reset(); renderHome(); }
    });

    renderHome();
    go('home');
  });
})();
