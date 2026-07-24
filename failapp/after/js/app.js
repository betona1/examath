/* app.js — examath AFTER
 * 화면 라우터 + 레슨 루프 (CPA 3관문: C 실습장 / P 연습장 / A 시험탑)
 * 홈 → 시작 → 문제(관문별 조작 → 답 고르기) → 무벌칙 피드백 → 완료
 */
(() => {
  'use strict';

  const LESSON_LEN = 5;
  const PRAISE = ['잘했어요! 🌟', '좋아요! 👍', '최고예요! 🎉', '훌륭해요! ✨', '딱 맞아요! 💚', '멋져요! 🌈'];

  // 관문 정의
  const GATE = {
    C: { name: '실습장', icon: '🧱', say: '블록을 쪼개서 계산해 볼까?', how: '블록으로', mode: 'concrete' },
    P: { name: '연습장', icon: '✏️', say: '이번엔 그림으로 풀어 볼까?', how: '그림(십틀)으로', mode: 'pictorial' },
    A: { name: '시험탑', icon: '🗼', say: '이제 숫자만! 세로셈으로 풀어봐', how: '세로셈으로', mode: 'abstract' },
  };

  const $ = (sel, el = document) => el.querySelector(sel);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  /* ---------- gentle sound ---------- */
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
      else if (kind === 'wrong') tone(300, 0.22, 'sine', 0.04);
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
    const next = Store.nextGate();               // {world,gate} | null
    $('#hx-xp').textContent = s.xp;
    $('#hx-streak').textContent = s.streakDays;

    const path = $('#home-path');
    path.innerHTML = '';
    Store.WORLDS.forEach(w => {
      const meta = Problems.WORLDS[w];
      const unlocked = Store.isWorldUnlocked(w);
      const cleared = Store.worldCleared(w);
      const isNowWorld = !!next && next.world === w;

      const row = document.createElement('div');
      row.className = 'node-row';

      const node = document.createElement('button');
      node.className = 'node' + (cleared ? ' done' : '') + (isNowWorld ? ' now' : '') + (!unlocked ? ' locked' : '');
      node.disabled = !unlocked;
      node.innerHTML = cleared ? '✓' : (!unlocked ? '🔒' : '★');
      node.addEventListener('click', () => startLesson(w, Store.nextGateInWorld(w)));

      const body = document.createElement('div');
      body.className = 'node-body';
      const label = document.createElement('div');
      label.className = 'node-label' + (isNowWorld ? ' hot' : '');
      label.innerHTML = `<b>WORLD ${w} · ${meta.title}</b><span>${meta.sub} · ${meta.badge}</span>`;

      const gates = document.createElement('div');
      gates.className = 'gates';
      Store.GATES.forEach(g => {
        const gm = GATE[g];
        const gdone = Store.gateDone(w, g);
        const gopen = Store.gateUnlocked(w, g);
        const gnow = !!next && next.world === w && next.gate === g;
        const b = document.createElement('button');
        b.className = 'gate ' + (gdone ? 'g-done' : gnow ? 'g-now' : gopen ? 'g-open' : 'g-lock');
        b.disabled = !gopen;
        b.innerHTML = `<span class="gi">${gdone ? '✓' : gm.icon}</span><i>${gm.name}</i>`;
        b.title = `${gm.name} — ${gm.how}`;
        b.addEventListener('click', (e) => { e.stopPropagation(); if (gopen) startLesson(w, g); });
        gates.appendChild(b);
      });

      body.append(label, gates);
      row.append(node, body);
      path.appendChild(row);
    });
  }

  /* ---------- lesson ---------- */
  let L = null;

  function startLesson(world, gate) {
    Store.touchStreak();
    const queue = [];
    let prev = null;
    for (let i = 0; i < LESSON_LEN; i++) {
      const p = Problems.make(world, prev);
      prev = p.key;
      queue.push(p);
    }
    L = { world, gate, queue, total: LESSON_LEN, correct: 0, answered: 0,
          xp: 0, start: Date.now(), renderer: null, ansSlot: null };

    const meta = Problems.WORLDS[world], gm = GATE[gate];
    $('#start-emoji').textContent = gm.icon;
    $('#start-world').textContent = `WORLD ${world} · ${meta.title}`;
    $('#start-sub').textContent = `${gm.name} · ${meta.sub}`;
    $('#start-meta').textContent = `${gm.how} 풀기 · 문제 ${LESSON_LEN}개`;
    go('start');
  }

  function say(t) { $('#say').textContent = t; }

  function playNext() {
    if (!L.queue.length) return showDone();
    const p = L.queue[0];
    L.cur = p;
    const gm = GATE[L.gate];

    // reset play UI
    $('#feedback').className = 'feedback';
    $('#feedback').innerHTML = '';
    $('#answerbar').innerHTML = '';
    $('#answerbar').classList.remove('show');
    $('#play-prog').style.width = clamp(L.correct / L.total * 100, 4, 100) + '%';
    $('#play-energy').textContent = '⚡ 5';
    say(gm.say);

    const eqEl = $('#eq');
    if (L.renderer) L.renderer.destroy();

    if (L.gate === 'A') {
      eqEl.style.display = 'none';
      L.renderer = Abstract.mount($('#blocks'), p, { onReady: () => askAnswer(p) });
      L.ansSlot = $('#blocks .vq');
    } else {
      eqEl.style.display = '';
      eqEl.innerHTML =
        `<span class="big num">${p.a}</span><span class="op">−</span>` +
        `<span class="big num">${p.b}</span><span class="op">=</span>` +
        `<span class="big num q" id="eq-ans">?</span>`;
      const skin = L.gate === 'P' ? CPA.skins.pictorial : CPA.skins.concrete;
      L.renderer = CPA.mount($('#blocks'), p, { skin, sound: Sound, onReady: () => askAnswer(p) });
      L.ansSlot = $('#eq-ans');
    }
    go('play');
  }

  function askAnswer(p) {
    say('그래서 답은 몇일까?');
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
    $('#answerbar').querySelectorAll('.choice').forEach(c => c.disabled = true);
    L.answered++;
    if (L.ansSlot) { L.ansSlot.textContent = p.answer; L.ansSlot.classList.add('filled'); }

    if (picked === p.answer) {
      btn.classList.add('ok');
      L.correct++;
      const xp = 4; L.xp += xp; Store.addXp(xp);
      Sound('correct');
      L.queue.shift();
      feedback(true, p);
    } else {
      btn.classList.add('no');
      Sound('wrong');
      $('#answerbar').querySelectorAll('.choice').forEach(c => {
        if (+c.textContent === p.answer) c.classList.add('reveal');
      });
      L.queue.shift();
      if (!p.requeued) { p.requeued = true; L.queue.push(p); }
      feedback(false, p);
    }
  }

  function feedback(ok, p) {
    const el = $('#feedback');
    if (ok) {
      const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
      const why = (p.a % 10) < (p.b % 10)
        ? '받아내림(10 빌려오기)을 잘 했어요.'
        : '차근차근 잘 뺐어요.';
      el.className = 'feedback ok show';
      el.innerHTML =
        `<div class="ttl">🌟 ${praise}</div><div class="sub">${why}</div>` +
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
    Store.completeGate(L.world, L.gate);
    const gm = GATE[L.gate];
    const acc = L.answered ? Math.round(L.correct / L.answered * 100) : 100;
    const secs = Math.round((Date.now() - L.start) / 1000);
    const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');

    $('#done-xp').textContent = '+' + L.xp;
    $('#done-acc').textContent = acc + '%';
    $('#done-time').textContent = `${mm}:${ss}`;

    let title = `${gm.icon} ${gm.name} 통과!`, note;
    if (L.gate === 'A') {
      note = Store.worldCleared(L.world)
        ? '🎉 시험탑 클리어! 다음 마을이 열렸어요'
        : '오늘도 한 걸음 컸어요 🌱';
    } else {
      note = `다음 관문(${GATE[Store.nextGateInWorld(L.world)] ? GATE[Store.nextGateInWorld(L.world)].name : ''})이 열렸어요 🌱`;
    }
    $('#done-title').textContent = title;
    $('#done-note').textContent = note;
    go('done');
  }

  /* ---------- wire ---------- */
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
