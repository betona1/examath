/* 수리 마을 — 화면 전환 · 지도 · 결과 · 변신 연출 · 부모님 방 */
window.SM = window.SM || {};
(function () {
  function $(id) { return document.getElementById(id); }
  const ui = SM.ui = {};
  let curWorld = 1;
  let lastResult = null;

  /* ---------- 화면 전환 ---------- */
  ui.show = function (name) {
    document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
    $('screen-' + name).classList.add('active');
  };

  /* ---------- 이펙트 ---------- */
  ui.burst = function () {
    const emojis = ['⭐', '✨', '🎉', '💛'];
    for (let i = 0; i < 14; i++) {
      const s = document.createElement('span');
      s.className = 'burst';
      s.textContent = emojis[i % emojis.length];
      s.style.left = (20 + Math.random() * 60) + '%';
      s.style.top = (30 + Math.random() * 30) + '%';
      s.style.setProperty('--dx', (Math.random() * 2 - 1).toFixed(2));
      s.style.animationDelay = (Math.random() * 0.25) + 's';
      document.body.append(s);
      setTimeout(function () { s.remove(); }, 1600);
    }
  };

  ui.shakeScreen = function () {
    const app = $('app');
    app.classList.remove('screen-shake');
    void app.offsetWidth;
    app.classList.add('screen-shake');
  };

  /* ---------- 숫자 패드 (P/A단계 · 부모 게이트 공용) ---------- */
  ui.numpad = function (panel, onSubmit, onChange) {
    panel.innerHTML = '';
    let val = '';
    const disp = document.createElement('div');
    disp.className = 'np-display';
    disp.textContent = '_';
    const grid = document.createElement('div');
    grid.className = 'np-grid';
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '←', '0', '✓'].forEach(function (k) {
      const b = document.createElement('button');
      b.className = 'np-key' + (k === '✓' ? ' np-ok' : (k === '←' ? ' np-del' : ''));
      b.textContent = k;
      b.addEventListener('pointerdown', function () {
        if (k === '←') { val = val.slice(0, -1); SM.audio.click(); }
        else if (k === '✓') { if (val !== '') onSubmit(parseInt(val, 10)); return; }
        else if (val.length < 3) { val += k; SM.audio.click(); }
        disp.textContent = val === '' ? '_' : val;
        if (onChange) onChange(val);
      });
      grid.append(b);
    });
    panel.append(disp, grid);
    return {
      clear: function () {
        val = '';
        disp.textContent = '_';
        if (onChange) onChange('');
      },
    };
  };

  /* ---------- 최고 변신 폼 (해금 기준) ---------- */
  function bestForm() {
    let w = SM.problems.WORLDS.length;
    while (w > 1 && !SM.state.worldUnlocked(w)) w--;
    return w;
  }

  /* ---------- 타이틀 화면 (엑사쿠킹math — 단일 게임) ---------- */
  function renderTitle() {
    const mount = $('titleChara');
    mount.innerHTML = '';
    const chara = SM.chara.create(mount, { world: 4, size: 170 }); /* 칼잡이 셰프 */
    setTimeout(function () {
      chara.say(chara.intro, 4200);
      chara.cheer(1800);
    }, 500);
    const info = SM.state.xpInfo();
    $('titleLevel').textContent = 'Lv.' + info.level + ' 셰프 아미고';
    ui.show('title');
  }
  ui.renderTitle = renderTitle;

  /* ---------- 마을 지도 ---------- */
  function renderMap() {
    const host = $('worldList');
    host.innerHTML = '';

    /* 놀이공원 입장 카드 (맨 위 — 미니게임 8종!) */
    const arcade = document.createElement('button');
    arcade.className = 'world-card arcade-entry';
    arcade.innerHTML =
      '<span class="wc-emoji">🎪</span>' +
      '<span class="wc-name">아미고 놀이공원 <small style="color:#e0736b">미니게임 8종!</small></span>' +
      '<span class="wc-desc">두더지·풍선·리듬·배틀·로켓·카트·낚시·얼음</span>' +
      '<span class="wc-grade">🥚 정답을 모아 펫 도감을 완성해요!</span>';
    arcade.addEventListener('pointerdown', function () { SM.audio.click(); SM.arcade.menu(); });
    host.append(arcade);

    SM.problems.WORLDS.forEach(function (w) {
      const unlocked = SM.state.worldUnlocked(w.id);
      const card = document.createElement('button');
      card.className = 'world-card' + (unlocked ? '' : ' locked');
      card.innerHTML =
        '<span class="wc-emoji">' + w.emoji + '</span>' +
        '<span class="wc-name">' + w.name + '</span>' +
        '<span class="wc-desc">' + w.desc + '</span>' +
        '<span class="wc-grade">' + w.grade + ' 수준 · 변신: ' + w.form + '</span>' +
        '<span class="wc-stars">⭐ ' + SM.state.worldStars(w.id) + ' / 9</span>' +
        (unlocked ? '' : '<span class="wc-lock">🔒 이전 마을의 시험탑을 통과하면 열려요</span>');
      const cm = document.createElement('span');
      cm.className = 'wc-chara';
      card.append(cm);
      SM.chara.create(cm, { world: w.id, size: 74 });
      if (unlocked) {
        card.addEventListener('pointerdown', function () { SM.audio.click(); openWorld(w.id); });
      }
      host.append(card);
    });
  }

  /* ---------- 월드(관문 선택) ---------- */
  function openWorld(id) {
    curWorld = id;
    const w = SM.problems.WORLDS.find(function (x) { return x.id === id; });
    $('worldTitle').textContent = w.emoji + ' ' + w.name;
    $('worldDesc').textContent = w.desc + ' · ' + w.grade + ' 수준';
    renderGates();
    ui.show('world');
  }
  ui.openWorld = openWorld;

  function renderGates() {
    const host = $('gateList');
    host.innerHTML = '';
    SM.problems.STAGES.forEach(function (s) {
      const unlocked = SM.state.stageUnlocked(curWorld, s.id);
      const rec = SM.state.get(curWorld, s.id);
      const card = document.createElement('button');
      card.className = 'gate-card' + (unlocked ? '' : ' locked');
      card.innerHTML =
        '<span class="gc-emoji">' + s.emoji + '</span>' +
        '<span class="gc-name">' + s.name + '</span>' +
        '<span class="gc-desc">' + s.desc + ' · ' + s.count + '문제</span>' +
        '<span class="gc-stars">' + '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) + '</span>' +
        (rec.cleared ? '<span class="gc-clear">통과! ✅</span>' : '') +
        (unlocked ? '' : '<span class="gc-lock">🔒 앞 관문을 먼저 통과해요</span>');
      if (unlocked) {
        card.addEventListener('pointerdown', function () { SM.audio.click(); SM.stages.start(curWorld, s.id); });
      }
      host.append(card);
    });
  }

  /* ---------- 결과 화면 ---------- */
  ui.showResult = function (o) {
    lastResult = o;
    const starsEl = $('resultStars');
    starsEl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const s = document.createElement('span');
      s.textContent = '⭐';
      s.className = 'rstar' + (i < o.stars ? ' lit' : '');
      s.style.animationDelay = (0.2 + i * 0.35) + 's';
      starsEl.append(s);
    }
    $('resultTitle').textContent =
      o.stars === 3 ? '완벽해요! 🏆' :
      o.stars === 2 ? '훌륭해요! 😄' :
      o.stars === 1 ? '잘했어요! 👍' : '괜찮아요, 다시 도전! 💪';
    let detail = '한 번에 맞힌 문제: ' + o.first + ' / ' + o.total;
    if (o.stage === 'A' && !o.cleared) {
      detail += ' — 시험탑 통과는 ' + Math.ceil(o.total * 0.8) + '문제 이상이면 돼요!';
    }
    $('resultDetail').textContent = detail;

    /* 아미고 응원 */
    const cm = $('resultChara');
    cm.innerHTML = '';
    const chara = SM.chara.create(cm, { world: o.world, size: 130 });
    setTimeout(function () {
      if (o.stars >= 1) { chara.cheer(2600); chara.say('해냈다! 정말 멋져!'); }
      else { chara.say('같이 다시 해보자! 할 수 있어!'); }
    }, 400);

    /* XP 바 */
    const r = o.xpResult;
    $('xpLabel').innerHTML = '<span>+' + o.xpGain + ' XP</span><span>Lv.' + r.level + '</span>';
    const fill = $('xpFill');
    fill.style.width = '0%';
    setTimeout(function () { fill.style.width = Math.round(r.into / r.need * 100) + '%'; }, 350);

    const banner = $('resultBanner');
    if (r.leveledUp) { banner.textContent = '⬆️ 레벨 업! Lv.' + r.level + ' 달성!'; banner.classList.remove('hidden'); }
    else if (o.newGate) { banner.textContent = '✅ 다음 관문이 열렸어요!'; banner.classList.remove('hidden'); }
    else banner.classList.add('hidden');

    ui.show('result');
    if (o.stars >= 2) SM.audio.fanfare();
    else if (o.stars >= 1) SM.audio.good();
    if (o.stars >= 1) ui.burst();

    /* 새 월드 = 새로운 변신 연출 */
    if (o.newWorld) {
      setTimeout(function () { showTransform(o.world + 1); }, 1300);
    }
  };

  /* ---------- 변신 연출 (새 월드 해금) ---------- */
  function showTransform(worldId) {
    const w = SM.problems.WORLDS.find(function (x) { return x.id === worldId; });
    if (!w) return;
    const ov = document.createElement('div');
    ov.className = 'overlay';
    const card = document.createElement('div');
    card.className = 'overlay-card';
    card.innerHTML =
      '<div class="transform-title">✨ 새로운 변신!</div>' +
      '<div class="transform-stage"><div class="tf-mount"></div></div>' +
      '<div class="transform-sub" id="tfSub">아미고가 변신하려고 해요…</div>' +
      '<div style="text-align:center; margin-top:14px;"><button class="btn btn-primary" data-ok>멋져! 🎉</button></div>';
    ov.append(card);
    document.body.append(ov);
    const chara = SM.chara.create(card.querySelector('.tf-mount'), { world: worldId - 1, size: 170 });
    card.querySelector('[data-ok]').addEventListener('pointerdown', function () { SM.audio.click(); ov.remove(); });
    setTimeout(function () {
      SM.audio.transform();
      SM.buzz([60, 40, 80]);
      chara.transformTo(worldId);
      ui.burst();
      card.querySelector('#tfSub').textContent = '"' + w.form + ' 아미고" 획득! ' + w.name + '이(가) 열렸어요!';
      setTimeout(function () { chara.cheer(2400); chara.say(chara.intro, 3600); }, 900);
    }, 1100);
  }

  /* ---------- 부모님 방 (곱셈 잠금 → 리포트) ---------- */
  function openParentGate() {
    SM.audio.click();
    const x = 3 + Math.floor(Math.random() * 7);
    const y = 3 + Math.floor(Math.random() * 7);
    const ov = document.createElement('div');
    ov.className = 'overlay';
    const card = document.createElement('div');
    card.className = 'overlay-card';
    card.innerHTML =
      '<div class="overlay-head"><b>👨‍👩‍👧 부모님 확인</b><button class="btn btn-small" data-close>닫기 ✕</button></div>' +
      '<p class="gate-q">' + x + ' × ' + y + ' = ?</p>' +
      '<div class="answer-panel gate-pad"></div>';
    ov.append(card);
    document.body.append(ov);
    card.querySelector('[data-close]').addEventListener('pointerdown', function () { ov.remove(); });
    const np = ui.numpad(card.querySelector('.gate-pad'), function (v) {
      if (v === x * y) { ov.remove(); showParent(); }
      else { SM.audio.bad(); card.querySelector('.gate-q').textContent = '다시 한번! ' + x + ' × ' + y + ' = ?'; np.clear(); }
    });
  }

  function showParent() {
    const host = $('parentBody');
    const info = SM.state.xpInfo();
    let html = '<p class="pnote">🐾 아미고 레벨: <b>Lv.' + info.level + '</b> (총 ' + info.xp + ' XP)</p>';
    html += '<table class="ptable"><tr><th>마을 (교육과정)</th><th>🧱 실습장</th><th>✏️ 연습장</th><th>🗼 시험탑</th></tr>';
    SM.problems.WORLDS.forEach(function (w) {
      html += '<tr><td>' + w.emoji + ' ' + w.name + '<br><small>' + w.grade + ' 수준</small></td>';
      ['C', 'P', 'A'].forEach(function (s) {
        const r = SM.state.get(w.id, s);
        html += '<td>' + (r.plays
          ? '★'.repeat(r.stars) + (r.cleared ? ' ✅' : '') + '<br><small>' + r.plays + '회</small>'
          : '—') + '</td>';
      });
      html += '</tr>';
    });
    html += '</table>';

    const log = SM.state.log.slice(-8).reverse();
    if (log.length) {
      html += '<h3>최근 기록</h3><table class="ptable"><tr><th>날짜</th><th>내용</th><th>한 번에 정답</th></tr>';
      log.forEach(function (l) {
        const w = SM.problems.WORLDS.find(function (x) { return x.id === l.world; });
        const s = SM.problems.STAGES.find(function (x) { return x.id === l.stage; });
        const d = new Date(l.ts);
        html += '<tr><td>' + (d.getMonth() + 1) + '/' + d.getDate() + '</td>' +
          '<td>' + w.name + ' · ' + s.name + '</td>' +
          '<td>' + l.firstTry + ' / ' + l.total + '</td></tr>';
      });
      html += '</table>';
    }

    html += '<p class="pnote">📚 <b>교육과정 매핑</b> — 초원 마을: 1학년 (받아내림 없는 뺄셈) / ' +
      '쪼개기 숲·바위산: 2학년 1~2학기 (받아내림 있는 두 자리 뺄셈)<br>' +
      '💡 시험탑(숫자로만 풀기) 정답률이 낮으면, 연습장·실습장을 다시 하며 "십 쪼개기" 개념을 복습시켜 주세요.</p>';
    host.innerHTML = html;
    ui.show('parent');
  }

  /* 기록 초기화: 두 번 눌러 확인 */
  let resetArmed = false;
  $('btnReset').addEventListener('pointerdown', function () {
    if (!resetArmed) {
      resetArmed = true;
      $('btnReset').textContent = '⚠️ 한 번 더 누르면 모든 기록이 삭제돼요!';
      setTimeout(function () { resetArmed = false; $('btnReset').textContent = '기록 초기화'; }, 3000);
    } else {
      SM.state.reset();
      resetArmed = false;
      $('btnReset').textContent = '기록 초기화';
      showParent();
    }
  });

  /* ---------- 버튼 연결 ---------- */
  /* 단일 게임: 바로 과일 싹둑으로! (마을/놀이공원 메뉴는 코드만 남기고 숨김) */
  $('btnStart').addEventListener('pointerdown', function () { SM.audio.click(); SM.arcade.start('fruit'); });
  $('btnParent').addEventListener('pointerdown', openParentGate);
  $('btnMapBack').addEventListener('pointerdown', function () { SM.audio.click(); renderTitle(); });
  $('btnWorldBack').addEventListener('pointerdown', function () { SM.audio.click(); renderMap(); ui.show('map'); });
  $('btnPlayBack').addEventListener('pointerdown', function () {
    SM.audio.click();
    if (SM.arcade && SM.arcade.active) SM.arcade.exit(); /* 미니게임 중이면 놀이공원으로 */
    else openWorld(curWorld);
  });
  $('btnArcadeBack').addEventListener('pointerdown', function () { SM.audio.click(); renderMap(); ui.show('map'); });
  $('btnParentBack').addEventListener('pointerdown', function () { SM.audio.click(); renderTitle(); });
  $('btnRetry').addEventListener('pointerdown', function () {
    SM.audio.click();
    if (lastResult) SM.stages.start(lastResult.world, lastResult.stage);
  });
  $('btnToWorld').addEventListener('pointerdown', function () { SM.audio.click(); openWorld(curWorld); });

  ui.openParentGate = openParentGate;

  /* 첫 화면: 복잡한 메뉴 전부 생략 — 켜자마자 게임 인트로! */
  SM.arcade.start('fruit');
})();
