/* 수리 마을 — 아미고 놀이공원 (미니게임 아케이드)
   아이들이 좋아하는 게임 형식에 뺄셈 정답 유도를 결합:
   🐹 두더지 팡팡 / 🎈 풍선 팡! / 🎵 리듬 탭(음악) / ⚔️ 몬스터 배틀
   + 🥚 알 뽑기: 정답 8개마다 알 부화 → 펫 도감 수집
   난이도는 해금된 가장 높은 월드의 문제를 사용 */
window.SM = window.SM || {};
SM.arcade = (function () {
  function $(id) { return document.getElementById(id); }

  const GAMES = [
    { id: 'fruit', name: '과일 싹둑', emoji: '🔪', desc: '날아오는 과일, 정답만 싹둑 두 동강!' },
    { id: 'mole', name: '두더지 팡팡', emoji: '🐹', desc: '정답 두더지만 뿅망치로!' },
    { id: 'balloon', name: '풍선 팡!', emoji: '🎈', desc: '날아가기 전에 정답 풍선을 팡!' },
    { id: 'rhythm', name: '리듬 탭', emoji: '🎵', desc: '음악 박자에 맞춰 정답을 탭!' },
    { id: 'battle', name: '몬스터 배틀', emoji: '⚔️', desc: '정답으로 몬스터를 물리쳐라!' },
    { id: 'rocket', name: '로켓 슈팅', emoji: '🚀', desc: '정답 운석을 레이저로 팡!' },
    { id: 'kart', name: '아미고 카트', emoji: '🏁', desc: '정답 게이트로 달려라!' },
    { id: 'fishing', name: '아미고 낚시', emoji: '🎣', desc: '정답 물고기를 낚아 올려라!' },
    { id: 'ice', name: '얼음 깨기', emoji: '🧊', desc: '정답 얼음 속 보물을 찾아라!' },
  ];

  const PETS = [
    { e: '🐤', n: '삐약이' }, { e: '🐰', n: '깡총이' }, { e: '🦊', n: '여우별' }, { e: '🐢', n: '느림보' },
    { e: '🦄', n: '무지개' }, { e: '🐙', n: '문어팔' }, { e: '🐸', n: '개굴이' }, { e: '🐼', n: '대나무' },
  ];

  let A = null; /* 진행 중 게임 세션 */

  function world() {
    let w = SM.problems.WORLDS.length;
    while (w > 1 && !SM.state.worldUnlocked(w)) w--;
    return w;
  }
  function el(t, c, html) { const e = document.createElement(t); e.className = c || ''; if (html) e.innerHTML = html; return e; }
  function R(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  /* ---------- 놀이공원 메뉴 ---------- */
  function menu() {
    const host = $('arcadeBody');
    host.innerHTML = '';
    const w = SM.problems.WORLDS.find(function (x) { return x.id === world(); });
    host.append(el('p', 'arcade-note', '지금 난이도: <b>' + w.emoji + ' ' + w.name + '</b> 문제로 놀아요! (마을을 깰수록 어려워져요)'));

    /* 알 진행 */
    const egg = SM.state.eggInfo();
    const eggCard = el('div', 'egg-card');
    eggCard.innerHTML =
      '<div class="egg-head"><span class="egg-icon">🥚</span><b>신비한 알</b>' +
      '<span class="egg-count">정답 ' + egg.prog + ' / ' + egg.need + '</span>' +
      '<button class="btn btn-small" id="btnDex">📖 펫 도감 (' + egg.pets.length + '/' + PETS.length + ')</button></div>' +
      '<div class="xp-bar egg-bar"><div class="xp-fill" style="width:' + Math.round(egg.prog / egg.need * 100) + '%"></div></div>' +
      '<div class="egg-tip">어디서든 정답 ' + egg.need + '개를 모으면 알이 부화해요!</div>';
    host.append(eggCard);
    eggCard.querySelector('#btnDex').addEventListener('pointerdown', showDex);

    const grid = el('div', 'arcade-grid');
    GAMES.forEach(function (g) {
      const card = el('button', 'gate-card arcade-card',
        '<span class="gc-emoji">' + g.emoji + '</span><span class="gc-name">' + g.name + '</span><span class="gc-desc">' + g.desc + '</span>');
      card.addEventListener('pointerdown', function () { SM.audio.click(); start(g.id); });
      grid.append(card);
    });
    host.append(grid);
    SM.ui.show('arcade');
  }

  /* ---------- 펫 도감 ---------- */
  function showDex() {
    SM.audio.click();
    const owned = SM.state.eggInfo().pets;
    const ov = el('div', 'overlay');
    const card = el('div', 'overlay-card');
    let html = '<div class="overlay-head"><b>📖 펫 도감</b><button class="btn btn-small" data-close>닫기 ✕</button></div><div class="dex-grid">';
    PETS.forEach(function (p, i) {
      const has = owned.indexOf(i) >= 0;
      html += '<div class="dex-slot' + (has ? ' dex-owned' : '') + '"><span class="dex-pet">' + (has ? p.e : '❓') + '</span><span class="dex-name">' + (has ? p.n : '???') + '</span></div>';
    });
    html += '</div>';
    card.innerHTML = html;
    ov.append(card);
    document.body.append(ov);
    card.querySelector('[data-close]').addEventListener('pointerdown', function () { ov.remove(); });
  }

  /* ---------- 부화 연출 ---------- */
  function showHatch(result) {
    const ov = el('div', 'overlay');
    const card = el('div', 'overlay-card hatch-card');
    if (result.bonus) {
      card.innerHTML = '<div class="transform-title">🥚 알 부화!</div><div class="hatch-pet">✨</div>' +
        '<div class="transform-sub">도감을 다 모아서 보너스 +30 XP!</div>' +
        '<div style="text-align:center;margin-top:12px;"><button class="btn btn-primary" data-ok>좋아! 🎉</button></div>';
    } else {
      const p = PETS[result.hatched];
      card.innerHTML = '<div class="transform-title">🥚 알이 부화했어요!</div>' +
        '<div class="hatch-pet hatch-egg">🥚</div>' +
        '<div class="transform-sub" id="hatchSub">두근두근…</div>' +
        '<div style="text-align:center;margin-top:12px;"><button class="btn btn-primary" data-ok>얏호! 🎉</button></div>';
    }
    ov.append(card);
    document.body.append(ov);
    card.querySelector('[data-ok]').addEventListener('pointerdown', function () { SM.audio.click(); ov.remove(); });
    if (!result.bonus) {
      setTimeout(function () {
        const p = PETS[result.hatched];
        const petEl = card.querySelector('.hatch-pet');
        petEl.textContent = p.e;
        petEl.classList.remove('hatch-egg');
        card.querySelector('#hatchSub').innerHTML = '<b>' + p.n + '</b> 획득! 도감에 저장됐어요';
        SM.audio.transform();
        SM.ui.burst();
      }, 1100);
    }
  }
  /* 다른 모드(stages)에서도 부르는 공용 훅 */
  function eggTick() {
    const r = SM.state.addEgg();
    if (r.hatched !== undefined || r.bonus) setTimeout(function () { showHatch(r); }, 900);
  }

  /* ---------- 공통 세션 ---------- */
  function begin(game, rounds) {
    cleanup();
    A = { game: game, rounds: rounds, i: 0, ok: 0, miss: 0, xp: 0, prev: null, timers: [], active: true };
    SM.ui.show('play');
    $('stageBadge').textContent = game.emoji + ' ' + game.name;
    $('combo').classList.add('hidden');
  }
  function timer(fn, ms, repeat) {
    const t = repeat ? setInterval(fn, ms) : setTimeout(fn, ms);
    A.timers.push({ t: t, repeat: repeat });
    return t;
  }
  function cleanup() {
    if (A) A.timers.forEach(function (x) { x.repeat ? clearInterval(x.t) : clearTimeout(x.t); });
    SM.audio.stopMusic();
    if (A) A.active = false;
  }
  function prob() {
    A.p = SM.problems.gen(world(), A.prev);
    A.prev = A.p;
    dots();
    eq(false);
    return A.p;
  }
  function eq(show) {
    $('equation').innerHTML = '<b>' + A.p.a + '</b> <span class="eq-op">−</span> <b>' + A.p.b + '</b> <span class="eq-op">=</span> ' +
      (show ? '<b class="eq-ans">' + A.p.answer + '</b>' : '<b class="eq-q">?</b>');
  }
  function dots() {
    const d = $('dots'); d.innerHTML = '';
    for (let i = 0; i < A.rounds; i++) {
      d.append(el('span', 'dot' + (i < A.i ? ' dot-done' : (i === A.i ? ' dot-cur' : ''))));
    }
  }
  function msg(t) { $('playMsg').textContent = t || ''; }
  function roundWin(bonusXp) {
    A.ok++;
    A.xp += 12 + (bonusXp || 0);
    eq(true);
    SM.audio.good();
    SM.buzz(50);
    SM.ui.burst();
    eggTick();
    A.i++;
    dots();
  }
  function finish(extraXp, subLine) {
    cleanup();
    A.xp += extraXp || 0;
    const r = SM.state.addXp(A.xp);
    const ov = el('div', 'overlay');
    const card = el('div', 'overlay-card hatch-card');
    card.innerHTML =
      '<div class="transform-title">' + A.game.emoji + ' ' + A.game.name + ' 끝!</div>' +
      '<div class="hatch-pet">🏆</div>' +
      (subLine ? '<div class="fb-rank">' + subLine + '</div>' : '') +
      '<div class="transform-sub">+' + A.xp + ' XP' + (r.leveledUp ? ' · ⬆️ 레벨 업! Lv.' + r.level : '') + '</div>' +
      '<div class="result-btns" style="justify-content:center;margin-top:14px;">' +
      '<button class="btn" data-again>다시 하기 🔁</button>' +
      '<button class="btn btn-primary" data-menu>처음으로 🏠</button></div>';
    ov.append(card);
    document.body.append(ov);
    SM.audio.fanfare();
    SM.ui.burst();
    card.querySelector('[data-again]').addEventListener('pointerdown', function () { SM.audio.click(); ov.remove(); start(A.game.id); });
    card.querySelector('[data-menu]').addEventListener('pointerdown', function () {
      SM.audio.click(); ov.remove();
      $('playBody').innerHTML = ''; /* 전체화면 게임 잔여물 제거 */
      SM.arcade.start("fruit"); /* 인트로로 */
    });
  }

  function start(id) {
    const game = GAMES.find(function (g) { return g.id === id; });
    if (id === 'fruit') fruit(game);
    else if (id === 'mole') mole(game);
    else if (id === 'balloon') balloon(game);
    else if (id === 'rhythm') rhythm(game);
    else if (id === 'battle') battle(game);
    else if (id === 'rocket') rocket(game);
    else if (id === 'kart') kart(game);
    else if (id === 'fishing') fishing(game);
    else if (id === 'ice') ice(game);
  }

  /* ================= 🐹 두더지 팡팡 ================= */
  function mole(game) {
    begin(game, 5);
    const body = $('playBody');
    body.innerHTML = '';
    const view = el('div', 'mole-view');
    body.append(view);
    const holes = [];
    for (let i = 0; i < 6; i++) {
      const h = el('div', 'mole-hole',
        '<div class="mole"><div class="mole-face"></div><div class="mole-sign"></div></div><div class="hole-lip"></div>');
      view.append(h);
      const m = h.querySelector('.mole');
      m.addEventListener('pointerdown', function () { whack(m); });
      holes.push({ el: m, up: false, val: 0 });
    }
    prob();
    msg('정답 두더지만 뿅망치로 잡아요!');
    let paused = false;

    timer(function () {
      if (paused || !A.active) return;
      const free = holes.filter(function (h) { return !h.up; });
      if (!free.length) return;
      const h = free[R(0, free.length - 1)];
      const answerVisible = holes.some(function (x) { return x.up && x.val === A.p.answer; });
      const wrongs = SM.problems.options(A.p, 3).filter(function (v) { return v !== A.p.answer; });
      h.val = (!answerVisible && Math.random() < 0.55) ? A.p.answer : wrongs[R(0, wrongs.length - 1)];
      h.el.querySelector('.mole-sign').textContent = h.val;
      h.up = true;
      h.el.classList.add('mole-up');
      timer(function () { hide(h); }, 2400); /* 아이 손 기준 넉넉하게 */
    }, 900, true);

    function hide(h) { h.up = false; h.el.classList.remove('mole-up', 'bonk'); }

    function whack(mEl) {
      if (paused || !A.active) return;
      const h = holes.find(function (x) { return x.el === mEl; });
      if (!h || !h.up) return;
      if (h.val === A.p.answer) {
        mEl.classList.add('bonk');
        SM.buzz(30);
        roundWin();
        paused = true;
        holes.forEach(hide);
        timer(function () {
          paused = false;
          if (A.i >= A.rounds) finish();
          else { prob(); msg('다음 두더지를 찾아라!'); }
        }, 1100);
      } else {
        mEl.classList.add('giggle');
        timer(function () { mEl.classList.remove('giggle'); }, 400);
        SM.audio.bad();
        A.miss++;
        msg('앗, 그 두더지가 아니야! 😝');
      }
    }
  }

  /* ================= 🎈 풍선 팡! ================= */
  function balloon(game) {
    begin(game, 5);
    const body = $('playBody');
    body.innerHTML = '';
    const view = el('div', 'balloon-view');
    body.append(view);
    prob();
    msg('정답 풍선이 날아가기 전에 팡!');
    let sinceAnswer = 99;

    timer(function () {
      if (!A.active) return;
      sinceAnswer++;
      const isAnswer = sinceAnswer >= 3 || Math.random() < 0.35;
      const answerFloating = view.querySelector('[data-ans="1"]');
      const wrongs = SM.problems.options(A.p, 4).filter(function (v) { return v !== A.p.answer; });
      const val = (isAnswer && !answerFloating) ? A.p.answer : wrongs[R(0, wrongs.length - 1)];
      if (val === A.p.answer) sinceAnswer = 0;
      spawn(val);
    }, 900, true);

    function spawn(val) {
      const b = el('div', 'balloon', '<span class="balloon-num">' + val + '</span><div class="balloon-string"></div>');
      b.style.left = R(8, 84) + '%';
      b.style.setProperty('--hue', R(0, 359));
      b.style.animationDuration = R(38, 52) / 10 + 's';
      if (val === A.p.answer) b.dataset.ans = '1';
      b.addEventListener('pointerdown', function () { pop(b, val); });
      b.addEventListener('animationend', function () { b.remove(); });
      view.append(b);
    }

    function pop(b, val) {
      if (!A.active || b.classList.contains('popped')) return;
      b.classList.add('popped');
      SM.audio.pop();
      SM.buzz(20);
      timer(function () { b.remove(); }, 300);
      if (val === A.p.answer) {
        roundWin();
        view.querySelectorAll('.balloon').forEach(function (x) { x.classList.add('popped'); setTimeout(function () { x.remove(); }, 300); });
        timer(function () {
          if (A.i >= A.rounds) finish();
          else { prob(); msg('다음 풍선을 노려라!'); }
        }, 1100);
      } else {
        SM.audio.bad();
        A.miss++;
        msg('그 풍선이 아니야! 🎈');
      }
    }
  }

  /* ================= 🎵 리듬 탭 ================= */
  function rhythm(game) {
    begin(game, 5);
    const body = $('playBody');
    body.innerHTML = '';
    const view = el('div', 'rhythm-view');
    const note = el('div', 'rhythm-note', '♪');
    const pads = el('div', 'rhythm-pads');
    view.append(note, pads);
    body.append(view);
    SM.audio.startMusic();
    SM.audio.onBeat = function () {
      pads.querySelectorAll('.rpad').forEach(function (p) {
        p.classList.remove('beat'); void p.offsetWidth; p.classList.add('beat');
      });
      note.classList.remove('beat'); void note.offsetWidth; note.classList.add('beat');
    };
    nextR();
    msg('박자에 맞춰 정답을 탭! 박자 정확하면 PERFECT!');

    function nextR() {
      prob();
      pads.innerHTML = '';
      SM.problems.options(A.p, 3).forEach(function (v) {
        const p = el('button', 'rpad', String(v));
        p.addEventListener('pointerdown', function () { tap(p, v); });
        pads.append(p);
      });
    }

    function tap(padEl, val) {
      if (!A.active) return;
      if (val === A.p.answer) {
        const since = performance.now() - (SM.audio.lastBeat || 0);
        const beatMs = SM.audio.beatMs || 1000;
        const perfect = since < 150 || (beatMs - since) < 150;
        if (perfect) {
          msg('🌟 PERFECT! 박자 최고!');
          note.textContent = '🌟';
          timer(function () { note.textContent = '♪'; }, 800);
        }
        roundWin(perfect ? 6 : 0);
        timer(function () {
          if (A.i >= A.rounds) finish();
          else { nextR(); msg('다음 곡조~ ♪'); }
        }, 1100);
      } else {
        padEl.classList.add('wiggle');
        timer(function () { padEl.classList.remove('wiggle'); }, 400);
        SM.audio.bad();
        A.miss++;
        msg('음~ 그 숫자가 아니야!');
      }
    }
  }

  /* ================= ⚔️ 몬스터 배틀 ================= */
  function battle(game) {
    begin(game, 5); /* 몬스터 HP 5 = 정답 5개 */
    const body = $('playBody');
    body.innerHTML = '';
    const view = el('div', 'battle-view');
    const stage = el('div', 'battle-stage');
    const amigoMount = el('div', 'battle-amigo');
    const monster = el('div', 'monster',
      '<div class="monster-body"><div class="m-eye m-eye-l"></div><div class="m-eye m-eye-r"></div><div class="m-mouth"></div><div class="m-horn m-horn-l"></div><div class="m-horn m-horn-r"></div></div>');
    stage.append(amigoMount, monster);
    const hud = el('div', 'battle-hud');
    const mhp = el('div', 'battle-hp');
    const shield = el('div', 'battle-shield');
    hud.append(shield, mhp);
    const answers = el('div', 'battle-answers');
    view.append(stage, hud, answers);
    body.append(view);
    const amigo = SM.chara.create(amigoMount, { world: world(), size: 96 });
    let hp = 5, sh = 3, lock = false;
    drawHud();
    nextR();
    msg('정답을 골라 몬스터를 공격하자!');

    function drawHud() {
      mhp.innerHTML = '몬스터 ' + '❤️'.repeat(hp) + '🖤'.repeat(5 - hp);
      shield.innerHTML = '아미고 ' + '🛡️'.repeat(sh);
    }
    function nextR() {
      prob();
      answers.innerHTML = '';
      SM.problems.options(A.p, 3).forEach(function (v) {
        const b = el('button', 'btn battle-btn', String(v));
        b.addEventListener('pointerdown', function () { pick(v); });
        answers.append(b);
      });
    }
    function pick(v) {
      if (lock || !A.active) return;
      lock = true;
      if (v === A.p.answer) {
        amigoMount.classList.add('attack');
        amigo.cheer(1200);
        timer(function () {
          monster.classList.add('hit');
          SM.audio.crash();
          SM.buzz([20, 20, 40]);
          hp--;
          drawHud();
          timer(function () {
            amigoMount.classList.remove('attack');
            monster.classList.remove('hit');
            roundWin();
            if (hp <= 0) {
              monster.classList.add('defeated');
              msg('몬스터를 물리쳤다! 🏆');
              timer(function () { finish(20); }, 1400);
            } else {
              timer(function () { nextR(); msg('한 방 더!'); lock = false; }, 900);
            }
          }, 450);
        }, 350);
      } else {
        monster.classList.add('lunge');
        amigo.sad(1200);
        SM.audio.bad();
        SM.buzz([40, 30, 40]);
        sh--;
        A.miss++;
        drawHud();
        msg(sh > 0 ? '으앗! 방패로 막았다! 다시!' : '방패가 다 닳았어… 숨 고르고 다시!');
        timer(function () {
          monster.classList.remove('lunge');
          if (sh <= 0) { sh = 3; drawHud(); }
          lock = false;
        }, 800);
      }
    }
  }

  /* ================= 🚀 로켓 슈팅 ================= */
  function rocket(game) {
    begin(game, 5);
    const body = $('playBody');
    body.innerHTML = '';
    const view = el('div', 'rocket-view');
    const ship = el('div', 'rocket-ship', '🚀');
    view.append(ship);
    body.append(view);
    prob();
    msg('정답 운석을 탭해서 레이저 발사!');
    let sinceAnswer = 99;

    timer(function () {
      if (!A.active) return;
      sinceAnswer++;
      const hasAns = view.querySelector('.asteroid[data-ans="1"]');
      const wrongs = SM.problems.options(A.p, 4).filter(function (v) { return v !== A.p.answer; });
      const val = (!hasAns && (sinceAnswer >= 3 || Math.random() < 0.35)) ? A.p.answer : wrongs[R(0, wrongs.length - 1)];
      if (val === A.p.answer) sinceAnswer = 0;
      const a = el('div', 'asteroid', '<span>' + val + '</span>');
      a.style.left = R(8, 84) + '%';
      a.style.animationDuration = R(45, 62) / 10 + 's';
      if (val === A.p.answer) a.dataset.ans = '1';
      a.addEventListener('pointerdown', function () { zap(a, val); });
      a.addEventListener('animationend', function () {
        const wasAns = a.dataset.ans === '1' && !a.classList.contains('boom');
        a.remove();
        if (wasAns && A.active) msg('놓쳤다! 또 떨어질 거야 🚀');
      });
      view.append(a);
    }, 1000, true);

    function zap(a, val) {
      if (!A.active || a.classList.contains('boom')) return;
      /* 레이저 빔 */
      const beam = el('div', 'laser-beam');
      beam.style.left = 'calc(' + a.style.left + ' + 27px)';
      view.append(beam);
      timer(function () { beam.remove(); }, 220);
      SM.audio.click();
      if (val === A.p.answer) {
        a.classList.add('boom');
        SM.audio.crash();
        SM.buzz(30);
        roundWin();
        view.querySelectorAll('.asteroid').forEach(function (x) { x.classList.add('boom'); setTimeout(function () { x.remove(); }, 350); });
        timer(function () {
          if (A.i >= A.rounds) finish();
          else { prob(); msg('다음 운석을 노려라!'); }
        }, 1100);
      } else {
        a.classList.add('wiggle');
        timer(function () { a.classList.remove('wiggle'); }, 400);
        SM.audio.bad();
        A.miss++;
        msg('그 운석이 아니야! ☄️');
      }
    }
  }

  /* ================= 🏁 아미고 카트 ================= */
  function kart(game) {
    begin(game, 5);
    const body = $('playBody');
    body.innerHTML = '';
    const view = el('div', 'kart-view');
    const road = el('div', 'kart-road');
    const kartMount = el('div', 'kart-amigo');
    view.append(road, kartMount);
    body.append(view);
    const amigo = SM.chara.create(kartMount, { world: world(), size: 74 });
    const LANES = [17, 50, 83];
    let lane = 1, row = null, vals = [], lock = false;
    setLane(1, false);
    nextR();
    msg('정답 게이트 차선을 탭해서 통과!');

    /* 차선 탭 영역 */
    LANES.forEach(function (x, i) {
      const zone = el('div', 'kart-lane-zone');
      zone.style.left = (i * 33.3) + '%';
      zone.addEventListener('pointerdown', function () { if (!lock) { SM.audio.click(); setLane(i, true); } });
      view.append(zone);
    });

    function setLane(i, animate) {
      lane = i;
      kartMount.style.transition = animate ? 'left .2s' : 'none';
      kartMount.style.left = LANES[i] + '%';
    }
    function nextR() {
      prob();
      vals = SM.problems.options(A.p, 3);
      row = el('div', 'gate-row');
      vals.forEach(function (v, i) {
        const g = el('div', 'gate', '<span>' + v + '</span>');
        g.addEventListener('pointerdown', function () { if (!lock) { SM.audio.click(); setLane(i, true); } });
        row.append(g);
      });
      row.addEventListener('animationend', evaluate);
      view.append(row);
    }
    function evaluate() {
      if (!A.active || !row) return;
      lock = true;
      const v = vals[lane];
      row.remove();
      row = null;
      if (v === A.p.answer) {
        kartMount.classList.add('boost');
        SM.buzz(40);
        roundWin();
        amigo.cheer(1200);
        timer(function () {
          kartMount.classList.remove('boost');
          lock = false;
          if (A.i >= A.rounds) finish();
          else { nextR(); msg('부스터! 다음 게이트!'); }
        }, 1100);
      } else {
        kartMount.classList.add('mud');
        amigo.sad(1200);
        SM.audio.bad();
        SM.buzz([40, 30, 40]);
        A.miss++;
        msg('첨벙! 진흙탕이야~ 다시 도전!');
        timer(function () {
          kartMount.classList.remove('mud');
          lock = false;
          nextR(); /* 같은 난이도 새 문제로 재도전 */
        }, 1100);
      }
    }
  }

  /* ================= 🎣 아미고 낚시 ================= */
  function fishing(game) {
    begin(game, 5);
    const body = $('playBody');
    body.innerHTML = '';
    const view = el('div', 'fish-view');
    view.append(el('div', 'fish-boat', '⛵'));
    body.append(view);
    prob();
    msg('정답 물고기를 탭해서 낚아 올려요!');
    let sinceAnswer = 99;

    timer(function () {
      if (!A.active) return;
      sinceAnswer++;
      const hasAns = view.querySelector('.fish[data-ans="1"]');
      const wrongs = SM.problems.options(A.p, 4).filter(function (v) { return v !== A.p.answer; });
      const val = (!hasAns && (sinceAnswer >= 3 || Math.random() < 0.35)) ? A.p.answer : wrongs[R(0, wrongs.length - 1)];
      if (val === A.p.answer) sinceAnswer = 0;
      const dir = Math.random() < 0.5;
      const f = el('div', 'fish ' + (dir ? 'fish-l' : 'fish-r'),
        '<span class="fish-emoji">' + (dir ? '🐠' : '🐟') + '</span><span class="fish-num">' + val + '</span>');
      f.style.top = R(28, 78) + '%';
      f.style.animationDuration = R(55, 85) / 10 + 's';
      if (val === A.p.answer) f.dataset.ans = '1';
      f.addEventListener('pointerdown', function () { hook(f, val); });
      f.addEventListener('animationend', function () { f.remove(); });
      view.append(f);
    }, 1100, true);

    function hook(f, val) {
      if (!A.active || f.classList.contains('caught')) return;
      if (val === A.p.answer) {
        f.classList.add('caught');
        SM.audio.pop();
        SM.buzz(30);
        roundWin();
        view.querySelectorAll('.fish').forEach(function (x) { if (x !== f) { x.classList.add('escape'); setTimeout(function () { x.remove(); }, 500); } });
        timer(function () {
          f.remove();
          if (A.i >= A.rounds) finish();
          else { prob(); msg('다음 물고기를 노려라!'); }
        }, 1100);
      } else {
        f.classList.add('escape');
        timer(function () { f.remove(); }, 500);
        SM.audio.bad();
        A.miss++;
        msg('앗, 그 물고기가 아니야! 도망갔다~');
      }
    }
  }

  /* ================= 🍲 요리 타임 (도마 썰기 = 곱셈 배열 모델) =================
     점검 문제를 맞히면 보상으로 등장!
     1단계: 파 썰기 (세로로 슥슥 — 조각 세기)
     2단계: 두부 곱셈 썰기 — 가로 h번 + 세로 v번 = (h+1)×(v+1)조각!
             같은 조각 수도 여러 방법으로 만들 수 있음 = 곱셈의 발견 */
  function cooking() {
    const body = $('playBody');
    body.innerHTML = '';
    const wrap = el('div', 'fruit-wrap fruit-full');
    const cv = document.createElement('canvas');
    cv.className = 'fruit-canvas';
    const bar = el('div', 'fruit-top');
    const exit = el('button', 'btn btn-small fruit-exit');
    exit.textContent = '✕';
    const title = el('div', 'fruit-eq');
    title.textContent = '🍲 요리 타임!';
    bar.append(exit, title);
    const msgEl = el('div', 'fruit-msg');
    const formula = el('div', 'cook-formula');
    const ctrl = el('div', 'cook-ctrl');
    const undoBtn = el('button', 'btn stair-btn', '↩ 한 번 되돌리기');
    ctrl.append(undoBtn);
    const chefMount = el('div', 'fruit-chef');
    wrap.append(cv, bar, msgEl, formula, ctrl, chefMount);
    body.append(wrap);
    const chef = SM.chara.create(chefMount, { world: 4, size: 84 });
    chef.say('이제 진짜 요리다! 🍲', 2600);

    const ctx = cv.getContext('2d');
    let W = 0, H = 0;
    function resize() {
      const r0 = wrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      W = r0.width; H = r0.height;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    /* 미션 */
    let stage = 1;
    const cutXs = [];                 /* 파: 실제로 자른 x 위치들 */
    const scallionTarget = R(4, 8);   /* 파 목표 조각 */
    const hCutYs = [], vCutXs = [];   /* 두부: 실제로 자른 위치들 */
    const order = [];                 /* 되돌리기용 순서 기록 */
    const rT = R(2, 5), cT = R(2, 9); /* 두부 목표: rT × cT 조각 (2~5단!) */
    const tofuTarget = rT * cT;
    let doneFlag = false;

    fMsg2('파를 ' + scallionTarget + '조각으로 썰어 줘! (위→아래로 슥!)');
    updateFormula();
    resize();
    window.addEventListener('resize', resize);

    exit.addEventListener('pointerdown', function () {
      SM.audio.click();
      body.innerHTML = '';
      SM.arcade.start('fruit');
    });
    undoBtn.addEventListener('pointerdown', function () {
      SM.audio.click();
      if (stage === 1) { cutXs.pop(); }
      else {
        const last = order.pop();
        if (last === 'h') hCutYs.pop();
        else if (last === 'v') vCutXs.pop();
      }
      updateFormula();
      draw();
    });

    function fMsg2(t) { msgEl.textContent = t || ''; }

    /* ---------- 칼질 입력: 스와이프 방향 판정 ---------- */
    let p0 = null;
    cv.addEventListener('pointerdown', function (e) {
      const r0 = cv.getBoundingClientRect();
      p0 = { x: e.clientX - r0.left, y: e.clientY - r0.top };
    });
    cv.addEventListener('pointerup', function (e) {
      if (!p0 || doneFlag) return;
      const r0 = cv.getBoundingClientRect();
      const p1 = { x: e.clientX - r0.left, y: e.clientY - r0.top };
      const dx = Math.abs(p1.x - p0.x), dy = Math.abs(p1.y - p0.y);
      if (dx < 30 && dy < 30) { p0 = null; return; }
      const vertical = dy > dx;
      const midX = (p0.x + p1.x) / 2, midY = (p0.y + p1.y) / 2;
      if (stage === 1) cutScallion(vertical, midX, midY);
      else cutTofu(vertical, midX, midY);
      p0 = null;
    });

    /* ---------- 1단계: 파 ---------- */
    function scallionRect() {
      const w = W * 0.66, h = Math.max(40, H * 0.09);
      return { x: (W - w) / 2, y: H * 0.5 - h / 2, w: w, h: h };
    }
    function cutScallion(vertical, mx, my) {
      const r0 = scallionRect();
      if (!(mx > r0.x - 30 && mx < r0.x + r0.w + 30 && my > r0.y - 80 && my < r0.y + r0.h + 80)) return;
      if (!vertical) { fMsg2('파는 위에서 아래로! 세로로 슥~'); SM.audio.swish(); return; }
      /* 실제 그은 자리! (양끝·기존 컷과 너무 가까우면 무시) */
      const px = Math.max(18, Math.min(r0.w - 18, mx - r0.x));
      if (cutXs.some(function (x) { return Math.abs(x - px) < 16; })) { fMsg2('거긴 이미 잘랐어! 옆을 썰어봐'); return; }
      if (cutXs.length >= 14) return;
      cutXs.push(px);
      SM.audio.slice();
      SM.buzz(15);
      draw();
      updateFormula();
      const n = cutXs.length + 1;
      if (n === scallionTarget) {
        fMsg2('파 ' + n + '조각 완성! 👏');
        chef.cheer(1500);
        SM.audio.good();
        setTimeout(function () {
          stage = 2;
          fMsg2('두부를 ' + tofuTarget + '조각으로! 가로✚세로로 썰어 봐 (방법은 여러 가지!)');
          chef.say('가로 줄 × 세로 칸 = 조각 수야!', 3200);
          updateFormula();
          draw();
        }, 1200);
      } else if (n > scallionTarget) {
        fMsg2('앗, 너무 많아! ↩ 되돌리기를 눌러');
      }
    }

    /* ---------- 2단계: 두부 (곱셈!) ---------- */
    function tofuRect() {
      const w = Math.min(W * 0.5, 520), h = Math.min(H * 0.44, w * 0.66);
      return { x: (W - w) / 2, y: H * 0.5 - h / 2, w: w, h: h };
    }
    function cutTofu(vertical, mx, my) {
      const r0 = tofuRect();
      if (!(mx > r0.x - 60 && mx < r0.x + r0.w + 60 && my > r0.y - 60 && my < r0.y + r0.h + 60)) return;
      if (vertical) {
        if (vCutXs.length >= 8) { fMsg2('세로는 여기까지!'); return; }
        const px = Math.max(14, Math.min(r0.w - 14, mx - r0.x));
        if (vCutXs.some(function (x) { return Math.abs(x - px) < 14; })) { fMsg2('거긴 이미 잘랐어!'); return; }
        vCutXs.push(px); order.push('v');
      } else {
        if (hCutYs.length >= 4) { fMsg2('가로는 여기까지!'); return; }
        const py = Math.max(12, Math.min(r0.h - 12, my - r0.y));
        if (hCutYs.some(function (y) { return Math.abs(y - py) < 12; })) { fMsg2('거긴 이미 잘랐어!'); return; }
        hCutYs.push(py); order.push('h');
      }
      SM.audio.slice();
      SM.buzz(15);
      updateFormula();
      jiggle(); /* 몰랑~ */
      const n = (hCutYs.length + 1) * (vCutXs.length + 1);
      if (n === tofuTarget) success();
      else if (n > tofuTarget) fMsg2('앗, ' + n + '조각이야! ↩ 되돌리기로 다시 맞춰봐');
    }

    function updateFormula() {
      if (stage === 1) {
        formula.textContent = '조각: ' + (cutXs.length + 1) + ' / ' + scallionTarget;
      } else {
        formula.innerHTML = '<b>' + (hCutYs.length + 1) + '</b> × <b>' + (vCutXs.length + 1) + '</b> = <b class="cf-n">' + ((hCutYs.length + 1) * (vCutXs.length + 1)) + '</b>조각 <small>(목표 ' + tofuTarget + ')</small>';
      }
    }

    function success() {
      doneFlag = true;
      SM.audio.fanfare();
      SM.buzz([60, 40, 80]);
      SM.ui.burst();
      chef.cheer(2600);
      const r2 = SM.state.addXp(25);
      const ov = el('div', 'overlay');
      const card = el('div', 'overlay-card hatch-card');
      card.innerHTML =
        '<div class="transform-title">🍲 두부찌개 완성!</div>' +
        '<div class="hatch-pet">🍲</div>' +
        '<div class="fb-rank">' + (hCutYs.length + 1) + ' × ' + (vCutXs.length + 1) + ' = ' + tofuTarget + '조각! 완벽한 칼질!</div>' +
        '<div class="transform-sub">+25 XP' + (r2.leveledUp ? ' · ⬆️ 레벨 업! Lv.' + r2.level : '') + ' · 바로 다음 판!</div>';
      ov.append(card);
      document.body.append(ov);
      setTimeout(function () {
        ov.remove();
        body.innerHTML = '';
        SM.arcade.start('fruit');
      }, 2600);
    }

    /* ---------- 그리기 ---------- */
    function draw() {
      ctx.clearRect(0, 0, W, H);
      /* 도마 */
      const bw = W * 0.8, bh = H * 0.66, bx = (W - bw) / 2, by = H * 0.5 - bh / 2;
      const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
      bg.addColorStop(0, '#d9ab6e'); bg.addColorStop(1, '#b07f44');
      ctx.fillStyle = bg;
      roundRect2(bx, by, bw, bh, 26); ctx.fill();
      ctx.strokeStyle = 'rgba(90,55,20,.5)'; ctx.lineWidth = 5;
      roundRect2(bx, by, bw, bh, 26); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,80,35,.25)'; ctx.lineWidth = 2;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(bx + 20, by + bh * i / 5); ctx.lineTo(bx + bw - 20, by + bh * i / 5); ctx.stroke();
      }
      if (stage === 1) drawScallion();
      else { drawScallionPile(); drawTofu(); }
    }

    function drawScallion() {
      const r0 = scallionRect();
      const gap = 6;
      /* 실제 자른 위치 기준으로 조각 나누기 (크기 제각각 = 리얼!) */
      const bounds = [0].concat(cutXs.slice().sort(function (a, b) { return a - b; })).concat([r0.w]);
      for (let i = 0; i < bounds.length - 1; i++) {
        const x0 = r0.x + bounds[i] + (i > 0 ? gap / 2 : 0);
        const x1 = r0.x + bounds[i + 1] - (i < bounds.length - 2 ? gap / 2 : 0);
        const segW = Math.max(6, x1 - x0);
        const t0 = (x0 - r0.x) / r0.w, t1 = (x1 - r0.x) / r0.w;
        const g = ctx.createLinearGradient(x0, 0, x0 + segW, 0);
        g.addColorStop(0, scallionColor(t0)); g.addColorStop(1, scallionColor(t1));
        ctx.fillStyle = g;
        roundRect2(x0, r0.y, segW, r0.h, Math.min(12, segW / 2)); ctx.fill();
        ctx.strokeStyle = 'rgba(30,70,25,.4)'; ctx.lineWidth = 2.5;
        roundRect2(x0, r0.y, segW, r0.h, Math.min(12, segW / 2)); ctx.stroke();
        /* 단면 (잘린 곳 = 연둣빛 링) */
        if (i > 0) {
          ctx.fillStyle = 'rgba(235,248,220,.95)';
          ctx.beginPath(); ctx.ellipse(x0 + 3, r0.y + r0.h / 2, 5, r0.h / 2 - 3, 0, 0, 6.29); ctx.fill();
        }
      }
      /* 뿌리 수염 */
      ctx.strokeStyle = 'rgba(200,190,160,.9)'; ctx.lineWidth = 2;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(r0.x, r0.y + r0.h / 2 + k * 4);
        ctx.lineTo(r0.x - 16, r0.y + r0.h / 2 + k * 6);
        ctx.stroke();
      }
    }
    function scallionColor(t) {
      /* 왼쪽 흰 뿌리 → 오른쪽 초록 잎 */
      if (t < 0.3) return '#f3efe0';
      if (t < 0.55) return '#cfe3b0';
      return t < 0.8 ? '#69a84f' : '#3d7a30';
    }
    function drawScallionPile() {
      /* 이미 썬 파: 구석에 소복하게 */
      const px = W * 0.13, py = H * 0.78;
      for (let i = 0; i < scallionTarget; i++) {
        const a = i * 2.4;
        ctx.fillStyle = i % 3 === 0 ? '#f3efe0' : (i % 3 === 1 ? '#69a84f' : '#cfe3b0');
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(a) * 26, py + Math.sin(a) * 12, 13, 9, a, 0, 6.29);
        ctx.fill();
        ctx.strokeStyle = 'rgba(30,70,25,.35)'; ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    let wobble = 0, jiggleTimer = null;
    function jiggle() {
      let t = 0;
      if (jiggleTimer) clearInterval(jiggleTimer);
      jiggleTimer = setInterval(function () {
        t++;
        wobble = Math.sin(t * 1.1) * Math.max(0, 14 - t) * 0.45;
        draw();
        if (t >= 16) { clearInterval(jiggleTimer); jiggleTimer = null; wobble = 0; draw(); }
      }, 16);
    }

    function drawTofu() {
      const r0 = tofuRect();
      const gap = 5;
      /* 실제 자른 위치 기준 격자 (칸 크기 제각각!) */
      const xs = [0].concat(vCutXs.slice().sort(function (a, b) { return a - b; })).concat([r0.w]);
      const ys = [0].concat(hCutYs.slice().sort(function (a, b) { return a - b; })).concat([r0.h]);
      const D = 16;   /* 입체 깊이 (윗면·옆면) */
      const rows = ys.length - 1, cols = xs.length - 1;
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          /* 몰랑: 조각들이 중심에서 살짝 밀렸다 돌아옴 */
          const wx = (j - (cols - 1) / 2) * wobble;
          const wy = (i - (rows - 1) / 2) * wobble;
          const x = r0.x + xs[j] + (j > 0 ? gap / 2 : 0) + wx;
          const y = r0.y + ys[i] + (i > 0 ? gap / 2 : 0) + wy;
          const pw = Math.max(6, xs[j + 1] - xs[j] - (j > 0 ? gap / 2 : 0) - (j < cols - 1 ? gap / 2 : 0));
          const ph = Math.max(6, ys[i + 1] - ys[i] - (i > 0 ? gap / 2 : 0) - (i < rows - 1 ? gap / 2 : 0));

          /* 바닥 그림자 */
          ctx.fillStyle = 'rgba(80,50,20,.22)';
          ctx.beginPath();
          ctx.ellipse(x + pw / 2 + 5, y + ph + 4, pw * 0.55, 7, 0, 0, 6.29);
          ctx.fill();

          /* 옆면 (오른쪽, 어둡게) */
          ctx.fillStyle = '#d8cdaa';
          ctx.beginPath();
          ctx.moveTo(x + pw, y);
          ctx.lineTo(x + pw + D * 0.7, y - D * 0.55);
          ctx.lineTo(x + pw + D * 0.7, y + ph - D * 0.55);
          ctx.lineTo(x + pw, y + ph);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(140,125,90,.5)'; ctx.lineWidth = 1.5; ctx.stroke();

          /* 윗면 (밝게) */
          const tg = ctx.createLinearGradient(x, y - D * 0.55, x, y);
          tg.addColorStop(0, '#fffef9'); tg.addColorStop(1, '#f6efdb');
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + D * 0.7, y - D * 0.55);
          ctx.lineTo(x + pw + D * 0.7, y - D * 0.55);
          ctx.lineTo(x + pw, y);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(150,140,110,.4)'; ctx.lineWidth = 1.5; ctx.stroke();

          /* 앞면 */
          const g = ctx.createLinearGradient(x, y, x, y + ph);
          g.addColorStop(0, '#fdf9ec'); g.addColorStop(1, '#eadfc2');
          ctx.fillStyle = g;
          roundRect2(x, y, pw, ph, 4); ctx.fill();
          ctx.strokeStyle = 'rgba(150,140,110,.45)'; ctx.lineWidth = 2;
          roundRect2(x, y, pw, ph, 4); ctx.stroke();
          /* 촉촉한 하이라이트 */
          ctx.fillStyle = 'rgba(255,255,255,.5)';
          ctx.beginPath();
          ctx.ellipse(x + pw * 0.28, y + ph * 0.24, pw * 0.16, ph * 0.1, -0.3, 0, 6.29);
          ctx.fill();
        }
      }
    }
    function roundRect2(x, y, w, h, r0) {
      ctx.beginPath();
      ctx.moveTo(x + r0, y);
      ctx.arcTo(x + w, y, x + w, y + h, r0);
      ctx.arcTo(x + w, y + h, x, y + h, r0);
      ctx.arcTo(x, y + h, x, y, r0);
      ctx.arcTo(x, y, x + w, y, r0);
      ctx.closePath();
    }
  }
  SM.arcadeCooking = cooking;

  /* ================= 🔪 과일 싹둑 (과일 닌자 × 뺄셈) =================
     캔버스 기반: 과일이 포물선으로 던져지고, 손가락으로 그으면 칼날 궤적 + 두 동강.
     정답 과일 = 싹둑! / 오답 과일 = 생명 하트 감소. 요리사 아미고와 함께 */
  function fruit(game) {
    begin(game, 5);
    const body = $('playBody');
    body.innerHTML = '';
    const wrapEl = el('div', 'fruit-wrap fruit-full'); /* 전체화면! */
    const cv = document.createElement('canvas');
    cv.className = 'fruit-canvas';
    const chefMount = el('div', 'fruit-chef');
    const flash = el('div', 'fruit-flash');
    /* 자체 HUD (전체화면 상단바) */
    const bar = el('div', 'fruit-top');
    const exitBtn = el('button', 'btn btn-small fruit-exit');
    exitBtn.textContent = '✕';
    const eqEl = el('div', 'fruit-eq');
    const roundEl = el('div', 'fruit-round');
    const pieceEl = el('div', 'fruit-pieces');
    const gaugeEl = el('div', 'fruit-gauge');
    bar.append(exitBtn, eqEl, roundEl, pieceEl, gaugeEl);
    const msgEl = el('div', 'fruit-msg');
    wrapEl.append(cv, bar, msgEl, chefMount, flash);
    body.append(wrapEl);
    const chef = SM.chara.create(chefMount, { world: 4, size: 84 }); /* 요리사 변신! */

    exitBtn.addEventListener('pointerdown', function () {
      SM.audio.click();
      cleanup();
      body.innerHTML = '';
      SM.arcade.start("fruit"); /* 인트로로 */
    });
    function fEq(show) {
      eqEl.innerHTML = A.p.a + ' − ' + A.p.b + ' = ' + (show ? '<b style="color:#8fe86b">' + A.p.answer + '</b>' : '<b style="color:#ffd66b">?</b>');
      roundEl.textContent = '🍽 문제 ' + (A.i + 1);
    }
    function fMsg(t) { msgEl.textContent = t || ''; }
    function drawPieces2() { pieceEl.textContent = '🍕 조각 ' + slicedTypes.length; }

    const ctx = cv.getContext('2d');
    let W = 0, H = 0;
    function resize() {
      const r = wrapEl.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    /* 과일 도감 (색·크기·무게 물리)
       무거울수록: 천천히 떠오르고(riseF↑) 빠르게 떨어짐(fall↑) */
    const TYPES = {
      watermelon: { r: 46, flesh: '#ff5b5b', riseF: 170, fall: 0.5, skin: '#1e6e2d' },
      melon: { r: 36, flesh: '#fdf6d8', riseF: 135, fall: 0.36, skin: '#e0b31a' },
      cucumber: { r: 38, flesh: '#e7f5d8', riseF: 115, fall: 0.3, skin: '#2c5e24' },
      carrot: { r: 36, flesh: '#ffc07a', riseF: 105, fall: 0.27, skin: '#ef7d15' },
      peach: { r: 32, flesh: '#ffe9c9', riseF: 92, fall: 0.24, skin: '#ee6a58' },
      tofu: { r: 34, flesh: '#fffdf2', riseF: 96, fall: 0.22, skin: '#efe9d2' },
      onion: { r: 32, flesh: '#f6f0dc', riseF: 108, fall: 0.28, skin: '#c98f3d' },
      mushroom: { r: 30, flesh: '#f2ead8', riseF: 88, fall: 0.22, skin: '#b08a5a' },
    };
    /* 재료별 최대 썰기 횟수 (수박·두부는 3번까지!) */
    const MAXCUT = { watermelon: 3, tofu: 3, melon: 2, cucumber: 2, carrot: 2, peach: 1, onion: 1, mushroom: 1 };
    const TYPE_KEYS = Object.keys(TYPES);

    let fruits = [], halves = [], drops = [], splats = [], smashes = [];
    const trails = new Map();   /* 손가락별 칼날 궤적 (멀티터치!) */
    const strokes = new Map();  /* 손가락별 스트로크 상태 */
    let lives = 3, running = false, roundActive = false;
    let slicedTypes = []; /* 내가 직접 썬 과일 → 2조각씩 */
    let gauge = 5, tired = false; /* 헛스윙 라이프 게이지 */
    function drawGauge() {
      gaugeEl.textContent = '🔪'.repeat(gauge) + '▪'.repeat(5 - gauge);
      gaugeEl.classList.toggle('gauge-tired', tired);
    }
    let missedTypes = []; /* 못 썰어서 바닥에 깨진 과일 → 통째 1개씩 */
    const GRAV = 0.16;

    /* 라운드가 오를수록 자동으로 어려워짐 (메뉴 없이 난이도 진행) */
    function fProb() {
      const w = A.i <= 1 ? 1 : (A.i <= 3 ? 2 : 3);
      A.p = SM.problems.gen(w, A.prev);
      A.prev = A.p;
    }
    /* 라운드 성공 (알 팝업 등 없이 심플하게) */
    function fWin() {
      A.ok++;
      A.xp += 12;
      SM.audio.good();
      SM.buzz(50);
      SM.ui.burst();
      A.i++;
    }
    /* 디버그 훅 (백그라운드 탭에서도 수동 프레임 진행) */
    SM.arcade.fdbg = {
      get fruits() { return fruits; },
      get halves() { return halves; },
      get size() { return { W: W, H: H }; },
      slice: function (i, ang) { if (fruits[i]) doSlice(fruits[i], ang || 0.5, false); },
      step: function (n) { for (let i = 0; i < (n || 1) && running; i++) update(); render(); },
    };

    showIntro();

    function flashRed() { flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); }

    /* ---------- 멋진 인트로 ---------- */
    function showIntro() {
      const ov = el('div', 'fruit-intro');
      const lv = SM.state.xpInfo().level;
      ov.innerHTML =
        '<button class="btn btn-small fi-parent">👨‍👩‍👧</button>' +
        '<div class="fi-slash"></div>' +
        '<div class="fi-slash fi-slash2"></div>' +
        '<div class="fi-emoji">🍉🥕🥒🧅🍄</div>' +
        '<h2 class="fi-title">엑사쿠킹<span class="title-math">math</span></h2>' +
        '<p class="fi-sub">칼잡이 셰프 아미고와 싹둑싹둑 뺄셈 요리!<br>정답 재료만 손가락으로 슥~ 베어요</p>' +
        '<div class="fi-chef"></div>' +
        '<span class="level-badge">Lv.' + lv + ' 셰프 아미고</span>' +
        '<button class="btn btn-big fi-start">요리 시작! 🔪</button>';
      wrapEl.append(ov);
      SM.chara.create(ov.querySelector('.fi-chef'), { world: 4, size: 130 });
      ov.querySelector('.fi-parent').addEventListener('pointerdown', function () { SM.ui.openParentGate(); });
      ov.querySelector('.fi-start').addEventListener('pointerdown', function () {
        SM.audio.slice();
        ov.remove();
        beginPlay();
      });
    }

    function beginPlay() {
      resize();
      window.addEventListener('resize', resize);
      running = true;
      roundActive = true;
      drawGauge();
      drawPieces2();
      SM.audio.startTense(); /* 긴장감 배경음악 */
      fProb();
      fEq(false);
      fMsg('정답 재료만 싹둑! 게이지가 닳을 때까지 도전! 🔪');
      chef.say(chef.intro, 2800);
      chef.hungry();
      tossWave();
      timer(tossWave, 4200, true);
      requestAnimationFrame(loop);
    }

    /* ---------- 던지기 (순차 발사: 한 개씩 시간차) ---------- */
    function tossWave() {
      if (!A.active || !running || !roundActive) return;
      const maxAir = W > 900 ? 6 : 4; /* 패드 가로는 더 풍성하게 */
      if (fruits.length >= maxAir) return; /* 하늘이 붐비면 쉬어가기 */
      const wrongs = SM.problems.options(A.p, 4).filter(function (v) { return v !== A.p.answer; });
      const hasAns = fruits.some(function (f) { return f.num === A.p.answer; });
      const n = W > 900 ? R(4, 5) : R(3, 4);
      let delay = 0;
      for (let i = 0; i < n; i++) {
        const num = (i === 0 && !hasAns) ? A.p.answer : wrongs[R(0, wrongs.length - 1)];
        timer(function () {
          if (A.active && running && roundActive) spawn(num, i, n);
        }, delay);
        delay += R(500, 850); /* 순차 + 시간차 */
      }
    }
    function spawn(num, i, n) {
      const type = TYPE_KEYS[R(0, TYPE_KEYS.length - 1)];
      const spec = TYPES[type];
      const x = W * (0.14 + 0.72 * Math.random());
      const sizeK = Math.min(1.5, Math.max(1, H / 460)); /* 큰 화면에선 과일도 큼직하게 */
      fruits.push({
        type: type, num: num, r: spec.r * sizeK,
        x: x, y: H + 70,
        y0: H + 70,
        apexY: 60 + Math.random() * 70 + spec.r, /* 화면 꼭대기 근처까지! */
        phase: 'up', t: 0,
        riseF: spec.riseF * (0.92 + Math.random() * 0.16),
        fall: spec.fall,
        vx: (Math.random() - 0.5) * 0.7, vy: 0,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.05,
      });
    }

    /* ---------- 칼질 입력 ---------- */
    cv.addEventListener('pointerdown', function (e) {
      strokes.set(e.pointerId, { hit: false, len: 0, cuts: 0 });
      trails.set(e.pointerId, []);
      addPoint(e);
    });
    cv.addEventListener('pointermove', function (e) { if (strokes.has(e.pointerId)) addPoint(e); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      cv.addEventListener(ev, function (e) {
        const st = strokes.get(e.pointerId);
        if (st && running && !tired && st.len > 60 && !st.hit) missSwing();
        strokes.delete(e.pointerId);
      });
    });

    /* 1타 2피/3피 콜아웃! */
    function callout(n) {
      if (n < 2) return;
      const label = n === 2 ? 'DOUBLE!' : (n === 3 ? 'TRIPLE!' : 'FANTASTIC!');
      const bonus = n === 2 ? 10 : (n === 3 ? 20 : 30);
      A.xp += bonus;
      const co = el('div', 'fruit-callout', label + '<span class="fc-bonus">+' + bonus + '</span>');
      wrapEl.append(co);
      setTimeout(function () { co.remove(); }, 1000);
      SM.audio.callout(strokeCuts);
      SM.buzz([30, 20, 60]);
    }

    /* 헛스윙! 게이지 1칸 감소 */
    function missSwing() {
      gauge--;
      drawGauge();
      SM.audio.swish();
      SM.buzz(10);
      if (gauge <= 0) endSession();
      else fMsg('휙~ 헛스윙! 재료를 잘 노려봐');
    }

    /* 게이지 소진 = 오늘의 요리 끝 → 점검 문제로 */
    function endSession() {
      if (!running) return;
      running = false;
      roundActive = false;
      SM.audio.stopMusic();
      SM.audio.fall();
      fMsg('칼이 다 닳았어! 오늘의 요리 점검 시간~ 🍽');
      chef.say('오늘 요리 점검하러 가자!', 2400);
      timer(function () { bonusRound(); }, 1200);
    }
    function addPoint(e) {
      const st = strokes.get(e.pointerId);
      const tr = trails.get(e.pointerId);
      if (!st || !tr) return;
      const r = cv.getBoundingClientRect();
      const p = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
      const last = tr[tr.length - 1];
      tr.push(p);
      if (tr.length > 22) tr.shift();
      if (last) {
        const dx = p.x - last.x, dy = p.y - last.y;
        st.len += Math.sqrt(dx * dx + dy * dy);
        if (!tired && dx * dx + dy * dy > 36) sliceCheck(last, p, st);
      }
    }
    function sliceCheck(p1, p2, st) {
      if (!running) return;
      const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      const hits = fruits.filter(function (f) { return segDist(p1, p2, f) < f.r * 0.95; });
      /* 한 번에 여러 개 베였으면 정답 과일 먼저 (나머지는 자유 컷 처리) */
      hits.sort(function (a, b) { return (b.num === A.p.answer) - (a.num === A.p.answer); });
      hits.forEach(function (f) { doSlice(f, ang, false, st); });
      /* 이미 잘린 조각도 또 썰 수 있음 (최대 횟수까지) — 썰수록 조각 적립! */
      halves.slice().forEach(function (h) {
        if (h.gen < (MAXCUT[h.type] || 1) && segDist(p1, p2, h) < h.r * 0.9) sliceHalf(h, ang, st);
      });
    }

    /* 조각을 또 썰기: 더 작은 조각 2개로 */
    function sliceHalf(h, ang, st) {
      const idx = halves.indexOf(h);
      if (idx < 0) return;
      halves.splice(idx, 1);
      slicedTypes.push(h.type); /* 조각 +1 */
      drawPieces2();
      if (st) { st.hit = true; st.cuts++; callout(st.cuts); }
      const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
      [-1, 1].forEach(function (s) {
        halves.push({
          type: h.type, r: h.r * 0.72, x: h.x, y: h.y,
          vx: h.vx + nx * 2.1 * s, vy: h.vy * 0.6 + ny * 2.1 * s - 0.8,
          rot: h.rot, vr: h.vr + s * 0.16,
          cut: ang, side: s, life: 1, gen: h.gen + 1,
        });
      });
      for (let i = 0; i < 7; i++) {
        drops.push({
          x: h.x, y: h.y,
          vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 4,
          r: 2 + Math.random() * 3, life: 1, color: TYPES[h.type].flesh,
        });
      }
      SM.audio.slice();
      SM.buzz(14);
    }
    function segDist(p1, p2, f) {
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((f.x - p1.x) * dx + (f.y - p1.y) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = p1.x + t * dx, cy = p1.y + t * dy;
      return Math.hypot(f.x - cx, f.y - cy);
    }

    /* ---------- 두 동강! ---------- */
    function doSlice(f, ang, freebie, st) {
      const idx = fruits.indexOf(f);
      if (idx < 0) return;
      fruits.splice(idx, 1);
      slicedTypes.push(f.type); slicedTypes.push(f.type); /* 1번 썰면 2조각! */
      drawPieces2();
      if (st) { st.hit = true; st.cuts++; callout(st.cuts); }
      const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
      [-1, 1].forEach(function (s) {
        halves.push({
          type: f.type, r: f.r, x: f.x, y: f.y,
          vx: f.vx + nx * 2.4 * s, vy: f.vy * 0.55 + ny * 2.4 * s - 1,
          rot: f.rot, vr: f.vr + s * 0.13,
          cut: ang, side: s, life: 1, gen: 1,
        });
      });
      for (let i = 0; i < 12; i++) {
        drops.push({
          x: f.x, y: f.y,
          vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 5,
          r: 2 + Math.random() * 4, life: 1, color: TYPES[f.type].flesh,
        });
      }
      splats.push({ x: f.x, y: f.y, r: f.r * 1.15, life: 1, color: TYPES[f.type].flesh });
      SM.audio.slice();
      SM.buzz(18);
      if (freebie) return;

      if (f.num === A.p.answer && roundActive) {
        roundActive = false;
        chef.cheer(1800);
        chef.say('완벽한 칼질이야! 🔪✨');
        fWin();
        fEq(true);
        gauge = Math.min(5, gauge + 1); /* 정답 = 게이지 회복 */
        drawGauge();
        /* 남은 재료는 자유 컷! (직접 베는 재미, 감점 없음) */
        fruits.forEach(function (o) { o.free = true; });
        fMsg('남은 재료도 마음껏 싹둑! 🍉');
        timer(function () {
          fProb();
          fEq(false);
          roundActive = true;
          fMsg('다음 재료 나갑니다~ 🍽');
          chef.hungry();
          tossWave();
        }, 1600);
      } else if (f.free) {
        /* 자유 컷: 과즙만 팡! 아무 일 없음 */
      } else if (f.num !== A.p.answer) {
        /* 오답: 게이지 1칸 감소 (게임오버 대신) */
        A.miss++;
        gauge--;
        drawGauge();
        flashRed();
        SM.audio.bad();
        SM.buzz([50, 40, 50]);
        chef.sad(1200);
        fMsg('땡! ' + A.p.a + ' − ' + A.p.b + '의 답이 아니야~ 😖');
        if (gauge <= 0) endSession();
      }
    }

    /* ---------- 🍽 보너스 문제: 내가 썬 조각으로 실감나는 뺄셈! ----------
       "오늘 썬 조각 N개 중 아미고가 M개를 냠냠! 몇 조각이 남았을까요?"
       조각을 10개씩 줄 세워 보여줌 → 자릿값(십/일) 감각까지 */
    function bonusRound() {
      /* 오늘 실제로 썬 조각 수 그대로! (깨진 재료는 버림 — 셈 제외) */
      let items = slicedTypes.map(function (t) { return { t: t, kind: 'half' }; });
      const total = items.length;
      if (total < 6) { finish(15); return; }
      /* 빼는 수: 총량에 비례해서 큼직하게 (두 자리 빼기 + 받아내림 유도) */
      let eat;
      if (total > 12) {
        const lo = Math.max(4, Math.floor(total * 0.25));
        const hi = Math.max(lo, Math.floor(total * 0.7));
        eat = R(lo, hi);
        const ones = total % 10;
        if (ones < 9) {
          for (let t2 = 0; t2 < 15; t2++) {
            if (eat % 10 > ones && eat < total) break;
            eat = R(lo, hi);
          }
        }
        if (eat >= total) eat = total - 1;
      } else {
        eat = R(2, total - 1);
      }
      const answer = total - eat;

      const ov = el('div', 'overlay fruit-bonus');
      const card = el('div', 'overlay-card');
      card.innerHTML =
        '<div class="transform-title">🍽 오늘의 요리 재료 점검!</div>' +
        '<div class="fb-cols"><div class="fb-left">' +
        '<p class="fb-story">오늘 싹둑 썬 조각 <b class="fb-num">' + total + '</b>개!' +
        (missedTypes.length ? ' <small>(떨어져 깨진 ' + missedTypes.length + '개는 버렸어요 🗑)</small>' : '') + '<br>' +
        '아미고가 <b class="fb-num">' + eat + '</b>개를 냠냠 먹었어요.</p>' +
        '<canvas class="fb-canvas"></canvas>' +
        '<div class="fb-q">몇 개가 남았을까요?</div>' +
        '<div class="fb-eq">' + total + ' − ' + eat + ' = ?</div>' +
        '</div><div class="fb-right"><div class="answer-panel fb-pad"></div></div></div>';
      ov.append(card);
      document.body.append(ov);

      /* 🎫 아빠 슈퍼패스: 화면 우측 상단에 항상 보이는 고정 버튼 */
      const passBtn = el('button', 'btn fb-pass-float', '🎫 아빠 슈퍼패스<br><small>남은 ' + SM.state.passLeft() + '장</small>');
      ov.append(passBtn);
      let passUsed = false;
      passBtn.addEventListener('pointerdown', function () {
        if (passUsed) return;
        const left = SM.state.usePass();
        if (left < 0) { passBtn.innerHTML = '🎫 다 썼어요!'; SM.audio.bad(); return; }
        passUsed = true;
        passBtn.innerHTML = '🎫 남은 ' + left + '장';
        /* 지금 보이는 문제의 정답을 숫자패드가 저절로 눌러서 보여줌 */
        const eqEl2 = card.querySelector('.fb-eq');
        const mm = eqEl2 ? eqEl2.textContent.match(/(\d+)\s*−\s*(\d+)/) : null;
        const ansV = mm ? (parseInt(mm[1]) - parseInt(mm[2])) : answer;
        const keys = Array.prototype.slice.call(card.querySelectorAll('.np-key'));
        const disp = card.querySelector('.np-display');
        const digits = String(ansV).split('');
        digits.forEach(function (ch, i) {
          setTimeout(function () {
            const k = keys.filter(function (x) { return x.textContent === ch; })[0];
            if (k) { k.classList.add('np-key-auto'); setTimeout(function () { k.classList.remove('np-key-auto'); }, 300); }
            if (disp) disp.textContent = (disp.textContent === '_' ? '' : disp.textContent) + ch;
            SM.audio.click();
          }, 420 * i);
        });
        setTimeout(function () {
          if (eqEl2 && mm) eqEl2.innerHTML = mm[1] + ' − ' + mm[2] + ' = <b style="color:#2e9e4f">' + ansV + '</b>';
          SM.audio.good();
          SM.ui.burst();
        }, 420 * digits.length + 200);
        setTimeout(function () {
          SM.state.addXp(A.xp); /* 게임 중 모은 XP는 지급 */
          card.innerHTML =
            '<div class="transform-title">🎫 아빠 슈퍼패스!</div>' +
            '<div class="hatch-pet">🎟️</div>' +
            '<div class="transform-sub">정답은 <b>' + ansV + '</b>! 눈에 담았지? 바로 다음 판! (남은 ' + left + '장)</div>';
          passBtn.remove();
          setTimeout(function () {
            ov.remove();
            cleanup();
            $('playBody').innerHTML = '';
            SM.arcade.start('fruit');
          }, 1600);
        }, 420 * digits.length + 1600);
      });

      /* 재료를 10개씩 줄 세워 그리기 */
      const bcv = card.querySelector('.fb-canvas');
      const bctx = bcv.getContext('2d');
      const cols = 10, cell = 36;
      const rows = Math.ceil(total / cols);
      const dpr = window.devicePixelRatio || 1;
      bcv.width = cols * cell * dpr; bcv.height = rows * cell * dpr;
      bcv.style.width = (cols * cell) + 'px'; bcv.style.height = (rows * cell) + 'px';
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* 먹을 것 인덱스 (뒤에서부터 — 세기 편하게) */
      const eaten = [];
      for (let i = total - 1; i >= total - eat; i--) eaten.push(i);

      function drawPieces(eatenCount) {
        bctx.clearRect(0, 0, cols * cell, rows * cell);
        for (let i = 0; i < total; i++) {
          const it = items[i];
          const skin = TYPES[it.t].skin, flesh = TYPES[it.t].flesh;
          const cx2 = (i % cols) * cell + cell / 2;
          const cy2 = Math.floor(i / cols) * cell + cell / 2;
          const isEaten = eaten.indexOf(i) >= 0 && eaten.indexOf(i) < eatenCount;
          bctx.save();
          bctx.translate(cx2, cy2);
          bctx.globalAlpha = isEaten ? 0.16 : 1;
          if (it.kind === 'half') {
            /* 썬 조각: 껍질 호 + 속살 반원 + 단면 디테일 */
            bctx.fillStyle = skin;
            bctx.beginPath(); bctx.arc(0, 2, 14, Math.PI, 0); bctx.fill();
            bctx.fillStyle = flesh;
            bctx.beginPath(); bctx.arc(0, 2, 10.5, Math.PI, 0); bctx.fill();
            if (it.t === 'watermelon') {
              bctx.fillStyle = '#2e1c12';
              bctx.beginPath(); bctx.arc(-4, -3, 1.4, 0, 6.29); bctx.fill();
              bctx.beginPath(); bctx.arc(3, -4, 1.4, 0, 6.29); bctx.fill();
            } else if (it.t === 'onion') {
              bctx.strokeStyle = 'rgba(190,150,80,.8)'; bctx.lineWidth = 1.4;
              bctx.beginPath(); bctx.arc(0, 2, 4, Math.PI, 0); bctx.stroke();
              bctx.beginPath(); bctx.arc(0, 2, 7.5, Math.PI, 0); bctx.stroke();
            }
            bctx.fillStyle = 'rgba(255,255,255,.9)';
            bctx.fillRect(-14, 1, 28, 2.2);
          } else {
            /* 깨진 재료: 찌부 + 금 + 과즙 */
            bctx.fillStyle = flesh;
            bctx.globalAlpha *= 0.9;
            bctx.beginPath(); bctx.ellipse(0, 9, 13, 3.5, 0, 0, 6.29); bctx.fill();
            bctx.globalAlpha = isEaten ? 0.16 : 1;
            const g2 = bctx.createRadialGradient(-3, -2, 2, 0, 2, 13);
            g2.addColorStop(0, flesh); g2.addColorStop(1, skin);
            bctx.fillStyle = g2;
            bctx.beginPath(); bctx.ellipse(0, 3, 13, 8, 0, 0, 6.29); bctx.fill();
            bctx.strokeStyle = 'rgba(50,25,10,.6)'; bctx.lineWidth = 1.6;
            bctx.beginPath(); bctx.moveTo(-6, 0); bctx.lineTo(-1, 3); bctx.lineTo(-4, 7);
            bctx.moveTo(6, -1); bctx.lineTo(2, 3); bctx.lineTo(5, 7); bctx.stroke();
          }
          if (isEaten) {
            bctx.globalAlpha = 0.9;
            bctx.strokeStyle = '#e04a3f'; bctx.lineWidth = 2.6;
            bctx.beginPath(); bctx.moveTo(-9, -8); bctx.lineTo(9, 6); bctx.stroke();
            bctx.beginPath(); bctx.moveTo(9, -8); bctx.lineTo(-9, 6); bctx.stroke();
          }
          bctx.restore();
        }
      }
      drawPieces(0);

      /* 아미고가 하나씩 냠냠 (연출 후 답 입력) */
      let k = 0;
      const eatTimer = setInterval(function () {
        k++;
        drawPieces(k);
        SM.audio.chomp();
        if (k >= eat) {
          clearInterval(eatTimer);
          const np = SM.ui.numpad(card.querySelector('.fb-pad'), function (v) {
            if (v === answer) {
              /* 정답! → 바로 새 판 시작 */
              SM.audio.fanfare();
              SM.buzz([60, 40, 80]);
              SM.ui.burst();
              A.xp += 30;
              const pieces = slicedTypes.length;
              const rank = pieces >= 26 ? '⚔️ 전설의 칼잡이' : (pieces >= 14 ? '🔥 일류 셰프' : '🍳 견습 요리사');
              const r = SM.state.addXp(A.xp);
              card.innerHTML =
                '<div class="transform-title">🎉 정답!</div>' +
                '<div class="hatch-pet">🏆</div>' +
                '<div class="fb-rank">오늘의 칼질 ' + pieces + '조각 — <b>' + rank + '</b>!</div>' +
                '<div class="transform-sub">+' + A.xp + ' XP' + (r.leveledUp ? ' · ⬆️ 레벨 업! Lv.' + r.level : '') + ' · 바로 새 판 시작! 🔪</div>';
              setTimeout(function () {
                ov.remove();
                cleanup();
                cooking(); /* 🍲 정답 보상 = 요리 타임! */
              }, 2000);
            } else {
              /* 오답 → 공부 타임 2문제 풀고 다시 도전! */
              SM.audio.bad();
              studyFlow(2);
            }
          });

          /* 📖 공부 타임: 문제를 더 풀어야 다시 도전할 수 있어요 */
          function studyFlow(count) {
            let idx = 0, sp = null, sprev = null;
            renderStudy();
            function renderStudy() {
              sp = SM.problems.gen(2, sprev);
              sprev = sp;
              card.innerHTML =
                '<div class="transform-title">📖 공부 타임!</div>' +
                '<div class="fb-cols"><div class="fb-left">' +
                '<p class="fb-story">아깝다! ' + count + '문제만 풀면 다시 도전할 수 있어요 (' + (idx + 1) + '/' + count + ')</p>' +
                '<div class="fb-eq" style="font-size:2.6rem">' + sp.a + ' − ' + sp.b + ' = ?</div>' +
                '</div><div class="fb-right"><div class="answer-panel fb-pad"></div></div></div>';
              const snp = SM.ui.numpad(card.querySelector('.fb-pad'), function (v) {
                if (v === sp.answer) {
                  SM.audio.good();
                  SM.ui.burst();
                  idx++;
                  if (idx >= count) { ov.remove(); bonusRound(); /* 새 점검 문제로 다시 도전 */ }
                  else renderStudy();
                } else {
                  SM.audio.bad();
                  card.querySelector('.fb-eq').textContent = '천천히! ' + sp.a + ' − ' + sp.b + ' = ?';
                  snp.clear();
                }
              });
            }
          }
        }
      }, 380);
      A.timers.push({ t: eatTimer, repeat: true });
    }

    function gameOver() {
      running = false;
      const ov = el('div', 'overlay');
      const card = el('div', 'overlay-card hatch-card');
      card.innerHTML =
        '<div class="transform-title">앗, 칼이 무뎌졌다! 🔪💦</div>' +
        '<div class="hatch-pet">😵‍💫</div>' +
        '<div class="transform-sub">오답 재료를 세 번 베었어요. 다시 도전!</div>' +
        '<div class="result-btns" style="justify-content:center;margin-top:14px;">' +
        '<button class="btn btn-primary" data-again>다시 하기 🔁</button>' +
        '<button class="btn" data-menu>처음으로 🏠</button></div>';
      ov.append(card);
      document.body.append(ov);
      card.querySelector('[data-again]').addEventListener('pointerdown', function () { SM.audio.click(); ov.remove(); start('fruit'); });
      card.querySelector('[data-menu]').addEventListener('pointerdown', function () {
        SM.audio.click(); ov.remove(); cleanup();
        $('playBody').innerHTML = ''; /* 전체화면 제거 */
        SM.arcade.start("fruit"); /* 인트로로 */
      });
    }

    /* ---------- 그리기 ---------- */
    function loop() {
      if (!cv.isConnected || !A.active) return;
      if (running) update();
      render();
      requestAnimationFrame(loop);
    }
    function update() {
      fruits.slice().forEach(function (f) {
        /* 무게 물리: 올라갈 땐 이징(무거울수록 느리게), 내려올 땐 무게별 중력 */
        if (f.phase === 'up') {
          f.t++;
          const k = Math.min(1, f.t / f.riseF);
          const ease = 1 - (1 - k) * (1 - k); /* ease-out: 꼭대기에서 사뿐 */
          f.y = f.y0 - (f.y0 - f.apexY) * ease;
          if (k >= 1) { f.phase = 'down'; f.vy = 0; }
        } else {
          f.vy += f.fall;
          f.y += f.vy;
        }
        f.x += f.vx;
        if (f.x < f.r * 0.7 || f.x > W - f.r * 0.7) f.vx = -f.vx; /* 벽에서 통 */
        f.rot += f.vr;
        /* 못 썰면 바닥에 쿵! 깨진 과일로 */
        if (f.phase === 'down' && f.y > H - f.r * 0.4) {
          fruits.splice(fruits.indexOf(f), 1);
          missedTypes.push(f.type);
          smashes.push({ type: f.type, x: f.x, y: H - f.r * 0.35, r: f.r, life: 1 });
          splats.push({ x: f.x, y: H - 8, r: f.r * 1.2, life: 1, color: TYPES[f.type].flesh });
          SM.audio.thud();
          if (f.num === A.p.answer && roundActive) fMsg('앗, 떨어져서 깨졌다! 또 던질게~');
        }
      });
      smashes.slice().forEach(function (s) {
        s.life -= 0.006;
        if (s.life <= 0) smashes.splice(smashes.indexOf(s), 1);
      });
      halves.slice().forEach(function (h) {
        h.vy += GRAV; h.x += h.vx; h.y += h.vy; h.rot += h.vr;
        if (h.y > H + 90) halves.splice(halves.indexOf(h), 1);
      });
      drops.slice().forEach(function (d) {
        d.vy += GRAV * 1.4; d.x += d.vx; d.y += d.vy; d.life -= 0.02;
        if (d.life <= 0) drops.splice(drops.indexOf(d), 1);
      });
      splats.slice().forEach(function (s) {
        s.life -= 0.004;
        if (s.life <= 0) splats.splice(splats.indexOf(s), 1);
      });
      const now = performance.now();
      trails.forEach(function (tr, id) {
        while (tr.length && now - tr[0].t > 280) tr.shift();
        if (!tr.length && !strokes.has(id)) trails.delete(id);
      });
    }
    function render() {
      ctx.clearRect(0, 0, W, H);
      /* 과즙 얼룩 */
      splats.forEach(function (s) {
        ctx.globalAlpha = s.life * 0.35;
        ctx.fillStyle = s.color;
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26 + s.r;
          ctx.beginPath();
          ctx.ellipse(s.x + Math.cos(a) * s.r * 0.5, s.y + Math.sin(a) * s.r * 0.5, s.r * 0.4, s.r * 0.28, a, 0, 6.29);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
      smashes.forEach(drawSmash);
      fruits.forEach(function (f) { drawWhole(f); drawLabel(f); });
      halves.forEach(drawHalf);
      drops.forEach(function (d) {
        ctx.globalAlpha = d.life;
        ctx.fillStyle = d.color;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.29); ctx.fill();
        ctx.globalAlpha = 1;
      });
      /* 칼날 궤적 (멀티터치: 손가락마다!) */
      const nowT = performance.now();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      trails.forEach(function (tr) {
        for (let i = 1; i < tr.length; i++) {
          const age = 1 - (nowT - tr[i].t) / 280;
          if (age <= 0) continue;
          ctx.strokeStyle = 'rgba(255,255,255,' + (age * 0.9) + ')';
          ctx.lineWidth = 12 * age;
          ctx.shadowColor = '#aef'; ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(tr[i - 1].x, tr[i - 1].y);
          ctx.lineTo(tr[i].x, tr[i].y);
          ctx.stroke();
        }
      });
      ctx.shadowBlur = 0;
    }
    function drawLabel(f) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.fillStyle = 'rgba(255,255,255,.94)';
      ctx.strokeStyle = 'rgba(0,0,0,.18)';
      ctx.lineWidth = 2;
      const w = 40, h = 25;
      roundRect(-w / 2, f.r * 0.55, w, h, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c23b2e';
      ctx.font = '900 17px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(f.num, 0, f.r * 0.55 + h / 2 + 1);
      ctx.restore();
    }
    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    /* 과일 본체 (사실적 그라데이션) */
    function drawWhole(f) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      paintFruit(f.type, f.r);
      ctx.restore();
    }
    function paintFruit(type, r) {
      let g;
      if (type === 'watermelon') {
        g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.2, 0, 0, r);
        g.addColorStop(0, '#7ec95f'); g.addColorStop(1, '#1e6e2d');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(16,70,26,.85)'; ctx.lineWidth = r * 0.16;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.99, i * 1.26 - 0.2, i * 1.26 + 0.28);
          ctx.stroke();
        }
      } else if (type === 'peach') {
        g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r);
        g.addColorStop(0, '#ffe0a8'); g.addColorStop(0.55, '#ff9d6e'); g.addColorStop(1, '#ee6a58');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(200,80,60,.5)'; ctx.lineWidth = r * 0.08;
        ctx.beginPath(); ctx.arc(r * 0.5, 0, r * 0.9, 2.4, 3.9); ctx.stroke();
        ctx.fillStyle = '#5aa544';
        ctx.beginPath(); ctx.ellipse(r * 0.15, -r * 1.02, r * 0.32, r * 0.14, 0.6, 0, 6.29); ctx.fill();
      } else if (type === 'melon') {
        g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r);
        g.addColorStop(0, '#ffef86'); g.addColorStop(1, '#e0b31a');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.8, 0, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(255,250,220,.8)'; ctx.lineWidth = r * 0.06;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.97, r * 0.78, 0, 1.3 + i * 0.25, 1.9 + i * 0.25);
          ctx.stroke();
        }
      } else if (type === 'carrot') {
        ctx.rotate(0.5);
        g = ctx.createLinearGradient(-r * 0.5, 0, r * 0.5, 0);
        g.addColorStop(0, '#ffab4a'); g.addColorStop(1, '#ef7d15');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-r * 0.42, -r);
        ctx.quadraticCurveTo(r * 0.52, -r * 0.6, r * 0.1, r * 0.95);
        ctx.quadraticCurveTo(0, r * 1.05, -r * 0.1, r * 0.95);
        ctx.quadraticCurveTo(-r * 0.55, -r * 0.55, -r * 0.42, -r);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(200,100,20,.55)'; ctx.lineWidth = r * 0.05;
        for (let i = 0; i < 3; i++) {
          const y = -r * 0.5 + i * r * 0.45;
          ctx.beginPath(); ctx.moveTo(-r * 0.3 + i * r * 0.05, y); ctx.lineTo(r * 0.22 - i * r * 0.05, y - r * 0.06); ctx.stroke();
        }
        ctx.fillStyle = '#5aa544';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.ellipse(i * r * 0.14, -r * 1.12, r * 0.1, r * 0.3, i * 0.4, 0, 6.29);
          ctx.fill();
        }
      } else if (type === 'cucumber') {
        ctx.rotate(0.9);
        g = ctx.createLinearGradient(-r * 0.4, 0, r * 0.4, 0);
        g.addColorStop(0, '#4d8f3e'); g.addColorStop(1, '#2c5e24');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.36, r * 1.05, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = 'rgba(190,225,170,.6)';
        for (let i = 0; i < 7; i++) {
          ctx.beginPath();
          ctx.arc((Math.sin(i * 2.3) * r * 0.2), -r * 0.8 + i * r * 0.27, r * 0.045, 0, 6.29);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(30,60,25,.8)';
        ctx.beginPath(); ctx.ellipse(0, -r * 1.0, r * 0.14, r * 0.09, 0, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, r * 1.0, r * 0.14, r * 0.09, 0, 0, 6.29); ctx.fill();
      } else if (type === 'tofu') { /* 두부: 몰랑한 하얀 네모 */
        ctx.rotate(0.15);
        g = ctx.createLinearGradient(-r, -r, r, r);
        g.addColorStop(0, '#fffef8'); g.addColorStop(1, '#ece5cd');
        ctx.fillStyle = g;
        roundRect(-r * 0.85, -r * 0.7, r * 1.7, r * 1.4, r * 0.16); ctx.fill();
        ctx.strokeStyle = 'rgba(160,150,120,.4)'; ctx.lineWidth = r * 0.05;
        roundRect(-r * 0.85, -r * 0.7, r * 1.7, r * 1.4, r * 0.16); ctx.stroke();
        ctx.strokeStyle = 'rgba(160,150,120,.25)';
        ctx.beginPath(); ctx.moveTo(-r * 0.85, -r * 0.3); ctx.lineTo(r * 0.85, -r * 0.3); ctx.stroke();
      } else if (type === 'onion') { /* 양파: 황금빛 껍질 + 결 */
        g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r);
        g.addColorStop(0, '#eec27a'); g.addColorStop(1, '#b0762a');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(0, r * 0.05, r * 0.92, r * 0.85, 0, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(140,90,30,.5)'; ctx.lineWidth = r * 0.05;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.ellipse(0, r * 0.05, r * 0.9 * (0.4 + 0.3 * (i + 2) / 2), r * 0.83, 0, -1.4, 1.4);
          ctx.stroke();
        }
        ctx.fillStyle = '#8a6a2a';
        ctx.beginPath(); ctx.moveTo(-r * 0.1, -r * 0.75); ctx.lineTo(0, -r * 1.1); ctx.lineTo(r * 0.1, -r * 0.75); ctx.closePath(); ctx.fill();
      } else { /* mushroom 양송이: 갓 + 기둥 */
        ctx.fillStyle = '#f5eee0';
        roundRect(-r * 0.28, -r * 0.1, r * 0.56, r * 0.95, r * 0.18); ctx.fill();
        g = ctx.createRadialGradient(-r * 0.3, -r * 0.6, r * 0.1, 0, -r * 0.25, r);
        g.addColorStop(0, '#d8bd92'); g.addColorStop(1, '#a3763e');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(0, -r * 0.25, r * 0.95, r * 0.62, 0, 3.14, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.25)';
        ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.55, r * 0.25, r * 0.12, -0.4, 0, 6.29); ctx.fill();
      }
      /* 하이라이트 */
      ctx.fillStyle = 'rgba(255,255,255,.28)';
      ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.42, r * 0.3, r * 0.16, -0.6, 0, 6.29); ctx.fill();
    }

    /* 반쪽 (잘린 단면 포함) */
    function drawHalf(h) {
      ctx.save();
      ctx.translate(h.x, h.y);
      /* 껍질 쪽: 절단선 기준 반쪽만 클리핑 */
      ctx.save();
      ctx.rotate(h.cut);
      ctx.beginPath();
      ctx.rect(-h.r * 2.4, h.side < 0 ? -h.r * 2.4 : 0, h.r * 4.8, h.r * 2.4);
      ctx.clip();
      ctx.rotate(-h.cut);
      ctx.rotate(h.rot);
      paintFruit(h.type, h.r);
      ctx.restore();
      /* 단면 (속살) */
      ctx.rotate(h.cut);
      ctx.translate(0, h.side * h.r * 0.06);
      const fg = ctx.createLinearGradient(0, -h.r * 0.2, 0, h.r * 0.2);
      fg.addColorStop(0, TYPES[h.type].flesh);
      fg.addColorStop(1, shade(TYPES[h.type].flesh));
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.ellipse(0, 0, h.r * 0.96, h.r * 0.26, 0, 0, 6.29); ctx.fill();
      if (h.type === 'watermelon') {
        ctx.fillStyle = '#2e1c12';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.ellipse(i * h.r * 0.3, 0, h.r * 0.05, h.r * 0.08, 0, 0, 6.29); ctx.fill();
        }
      } else if (h.type === 'peach') {
        ctx.fillStyle = '#8a5a30';
        ctx.beginPath(); ctx.ellipse(0, 0, h.r * 0.2, h.r * 0.13, 0, 0, 6.29); ctx.fill();
      } else if (h.type === 'cucumber' || h.type === 'melon') {
        ctx.fillStyle = 'rgba(160,150,90,.5)';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.ellipse(i * h.r * 0.24, 0, h.r * 0.04, h.r * 0.06, 0, 0, 6.29); ctx.fill();
        }
      } else if (h.type === 'onion') { /* 양파 나이테! */
        ctx.strokeStyle = 'rgba(190,150,80,.7)';
        ctx.lineWidth = h.r * 0.045;
        for (let i = 1; i <= 3; i++) {
          ctx.beginPath(); ctx.ellipse(0, 0, h.r * 0.26 * i, h.r * 0.08 * i, 0, 0, 6.29); ctx.stroke();
        }
      }
      ctx.restore();
    }

    /* 바닥에 깨진 재료 (납작 + 금) */
    function drawSmash(s) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.globalAlpha = Math.min(1, s.life * 2.5);
      ctx.scale(1, 0.4); /* 납작하게 찌부 */
      paintFruit(s.type, s.r);
      ctx.scale(1, 2.5);
      ctx.strokeStyle = 'rgba(60,30,15,.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-s.r * 0.5, -s.r * 0.1); ctx.lineTo(-s.r * 0.1, 0); ctx.lineTo(-s.r * 0.3, s.r * 0.12);
      ctx.moveTo(s.r * 0.5, -s.r * 0.08); ctx.lineTo(s.r * 0.15, 0.02); ctx.lineTo(s.r * 0.35, s.r * 0.12);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    function shade(hex) {
      const n = parseInt(hex.slice(1), 16);
      const r = Math.max(0, (n >> 16) - 40), g = Math.max(0, ((n >> 8) & 255) - 40), b = Math.max(0, (n & 255) - 40);
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    }
  }

  /* ================= 🧊 얼음 깨기 ================= */
  function ice(game) {
    begin(game, 5);
    const body = $('playBody');
    body.innerHTML = '';
    const view = el('div', 'ice-view');
    body.append(view);
    nextR();
    msg('정답 얼음을 깨면 보물이 나와요!');

    function nextR() {
      prob();
      view.innerHTML = '';
      SM.problems.options(A.p, 6).forEach(function (v) {
        const b = el('button', 'ice-block', '<span class="ice-num">' + v + '</span>');
        b.addEventListener('pointerdown', function () { crack(b, v); });
        view.append(b);
      });
    }
    function crack(b, v) {
      if (!A.active || b.classList.contains('shatter') || b.classList.contains('cracked')) return;
      if (v === A.p.answer) {
        b.classList.add('shatter');
        b.innerHTML = '<span class="ice-gem">💎</span>';
        SM.audio.crash();
        SM.buzz(40);
        roundWin();
        timer(function () {
          if (A.i >= A.rounds) finish();
          else { nextR(); msg('다음 보물을 찾아라!'); }
        }, 1200);
      } else {
        b.classList.add('cracked');
        SM.audio.bad();
        A.miss++;
        msg('앗 차가워! 이 얼음이 아니야~ 🐧');
      }
    }
  }

  return {
    menu: menu, start: start, eggTick: eggTick, PETS: PETS,
    get active() { return !!(A && A.active); },
    exit: function () { cleanup(); menu(); },
  };
})();
