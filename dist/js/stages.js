/* 수리 마을 — 스테이지(CPA 3단계) 진행 로직 + 아미고/콤보/XP
   C(실습장): 배고픈 아미고에게 블록 먹이기 — 완주하면 통과
   P(연습장): 그림에 ✕표시로 풀고 답 입력
   A(시험탑): 세로셈 + 숫자패드. 5문제 중 4문제 한 번에 맞히면 통과 → 다음 월드 해금 */
window.SM = window.SM || {};
SM.stages = (function () {
  let S = null;
  function $(id) { return document.getElementById(id); }
  function stageInfo(id) { return SM.problems.STAGES.find(function (s) { return s.id === id; }); }

  const XP_BASE = { C: 10, P: 15, A: 20 };
  const PRAISE = ['딩동댕! 최고야! 🎉', '우와, 천재인데?', '냠냠~ 정답이야!', '완전 멋져! ✨', '그렇지, 바로 그거야!'];

  function start(world, stage) {
    S = {
      world: world, stage: stage,
      total: stageInfo(stage).count,
      idx: 0, firstTry: 0, prev: null,
      curFirst: true, lock: false,
      combo: 0, xp: 0, chara: null,
      bossHp: stageInfo(stage).count, /* 보스탑: 정답 1개 = 보스 HP 1 */
      battle: null,
    };
    SM.ui.show('play');
    const info = stageInfo(stage);
    $('stageBadge').textContent = info.emoji + ' ' + info.name;
    updateCombo();
    next();
  }

  function next() {
    if (S.idx >= S.total) return finish();
    S.p = SM.problems.gen(S.world, S.prev);
    S.prev = S.p;
    S.curFirst = true;
    S.lock = false;
    render();
  }

  function renderDots() {
    const d = $('dots');
    d.innerHTML = '';
    for (let i = 0; i < S.total; i++) {
      const s = document.createElement('span');
      s.className = 'dot' + (i < S.idx ? ' dot-done' : (i === S.idx ? ' dot-cur' : ''));
      d.append(s);
    }
  }

  function updateCombo() {
    const c = $('combo');
    if (S && S.combo >= 2) {
      c.textContent = '🔥 콤보 x' + S.combo;
      c.classList.remove('hidden');
      c.classList.remove('combo'); void c.offsetWidth; c.classList.add('combo');
    } else {
      c.classList.add('hidden');
    }
  }

  function setEquation(showAnswer) {
    const p = S.p;
    $('equation').innerHTML =
      '<b>' + p.a + '</b> <span class="eq-op">' + (p.op === '-' ? '−' : '+') + '</span> <b>' + p.b + '</b> <span class="eq-op">=</span> ' +
      (showAnswer ? '<b class="eq-ans">' + p.answer + '</b>' : '<b class="eq-q">?</b>');
  }

  function msg(t) { $('playMsg').textContent = t || ''; }

  function render() {
    renderDots();
    setEquation(false);
    msg('');
    const body = $('playBody');
    body.innerHTML = '';
    if (S.stage === 'C') renderC(body);
    else if (S.stage === 'P') renderP(body);
    else renderA(body);
  }

  function mountChara(parent, size) {
    const row = document.createElement('div');
    row.className = 'chara-row';
    const mount = document.createElement('div');
    row.append(mount);
    parent.append(row);
    const chara = SM.chara.create(mount, { world: S.world, size: size || 130 });
    S.chara = chara;
    return { row: row, chara: chara };
  }

  /* ---------- C단계: 실습장 = 배고픈 아미고 먹이기 (Concrete) ---------- */
  function renderC(body) {
    const wrap = document.createElement('div');
    wrap.className = 'boardwrap';
    body.append(wrap);

    const m = mountChara(body, 135);
    const chara = m.chara;
    const tummy = document.createElement('div');
    tummy.className = 'tummy';
    m.row.append(tummy);
    chara.hungry();
    chara.say('배고파~ ' + S.p.b + '개 먹고 싶어! 🍴');

    SM.blocks.create(wrap, {
      a: S.p.a, b: S.p.b, op: S.p.op, skin: 'concrete',
      feedMode: true, noTray: true, flyTo: chara.el,
      onMsg: function (t) { chara.say(t, 2800); },
      onFed: function () { chara.chomp('hungry'); SM.buzz(15); },
      onCount: function (st) {
        const parts = [];
        if (st.needTens > 0) parts.push('십 ' + st.doneTens + '/' + st.needTens);
        parts.push('낱개 ' + st.doneOnes + '/' + st.needOnes);
        tummy.textContent = st.finished ? '🍽 배불러요!' : '🍽 냠냠: ' + parts.join(' · ');
      },
      onDone: function (r) {
        setEquation(true);
        chara.cheer(2400);
        chara.say('꺼억~ 배불러! 남은 건 ' + S.p.answer + '! 🎉');
        msg('십 ' + r.tens + '개 + 낱개 ' + r.ones + '개 = ' + S.p.answer);
        SM.audio.burp();
        SM.buzz([40, 60, 40]);
        addCombo('C');
        SM.ui.burst();
        if (SM.arcade) SM.arcade.eggTick();
        S.idx++;
        setTimeout(next, 2000);
      },
    });
  }

  /* ---------- P단계: 하늘길 ----------
     WORLD 1(쉬움): 계단 내려가기 (수직선 세기)
     WORLD 2·3(중·상): 구름 오르기 — 정답 구름으로 점프, 함정 구름은 펑! */
  function renderP(body) {
    if (S.world >= 2) return renderClouds(body);

    const wrap = document.createElement('div');
    wrap.className = 'boardwrap';
    body.append(wrap);
    S.chara = null; /* 계단 위 아미고는 stairs가 직접 관리 */
    msg(S.p.a + '에서 출발! ' + S.p.b + '칸 내려간 곳에서 ✓를 눌러!');

    SM.stairs.create(wrap, {
      a: S.p.a, b: S.p.b, world: S.world,
      onMsg: msg,
      onCheck: function (ok) {
        if (ok) {
          correct();
        } else {
          /* 추락 연출은 stairs가 담당 — 여기선 기록만 (무한 재도전 가능) */
          S.curFirst = false;
          S.combo = 0;
          updateCombo();
        }
      },
    });
  }

  /* 구름 오르기: 한 번의 등반이 한 세션 (층 = 문제) */
  function renderClouds(body) {
    const wrap = document.createElement('div');
    wrap.className = 'boardwrap';
    body.append(wrap);
    S.chara = null;
    msg('◀▶로 조종! 통통 튀면서 정답 구름에 착지해요!');

    SM.clouds.create(wrap, {
      world: S.world,
      layers: S.total,
      hardFall: S.world >= 3, /* 난이도 상: 바닥까지 추락 */
      onEquation: function (p, idx, solvedAgain) {
        S.p = p;
        S.idx = Math.max(S.idx, 0);
        renderDots();
        setEquation(!!solvedAgain);
        if (!solvedAgain) msg('답 구름 위로 조종해서 착지!');
      },
      onMsg: msg,
      onLayer: function (ok, firstTry) {
        if (ok) {
          if (firstTry) S.firstTry++;
          setEquation(true);
          addCombo('P');
          SM.audio.good();
          SM.buzz(50);
          SM.ui.burst();
          if (SM.arcade) SM.arcade.eggTick();
          S.idx++;
          renderDots();
        } else {
          S.combo = 0;
          updateCombo();
        }
      },
      onSummit: function () {
        msg('정상 도착! 🚩 최고야!');
        SM.audio.fanfare();
        SM.ui.burst();
        S.idx = S.total;
        setTimeout(next, 1600);
      },
    });
  }

  /* ---------- A단계: 보스탑 (Abstract 세로셈 = 보스전!) ----------
     정답 = 아미고가 보스 공격, 오답 = 보스가 돌진. HP 5 다 깎으면 승리 */
  function renderA(body) {
    const wrap = document.createElement('div');
    wrap.className = 'a-wrap';
    body.append(wrap);

    /* 보스전 무대 */
    const scene = document.createElement('div');
    scene.className = 'battle-view a-battle';
    const stage = document.createElement('div');
    stage.className = 'battle-stage';
    const amigoMount = document.createElement('div');
    amigoMount.className = 'battle-amigo';
    const monster = document.createElement('div');
    monster.className = 'monster';
    monster.innerHTML =
      '<div class="monster-body"><div class="m-eye m-eye-l"></div><div class="m-eye m-eye-r"></div>' +
      '<div class="m-mouth"></div><div class="m-horn m-horn-l"></div><div class="m-horn m-horn-r"></div></div>';
    stage.append(amigoMount, monster);
    const hud = document.createElement('div');
    hud.className = 'battle-hud';
    hud.innerHTML = '<div>👾 보스 ' + '❤️'.repeat(S.bossHp) + '🖤'.repeat(S.total - S.bossHp) + '</div>';
    scene.append(stage, hud);
    wrap.append(scene);

    const chara = SM.chara.create(amigoMount, { world: S.world, size: 92 });
    S.chara = chara;
    S.battle = { monster: monster, amigoMount: amigoMount };
    if (S.idx === 0) chara.say('세로셈으로 보스를 물리치자!');

    const vf = buildVform(S.p);
    wrap.append(vf.el);

    const panel = document.createElement('div');
    panel.className = 'answer-panel no-display';
    wrap.append(panel);
    const np = SM.ui.numpad(panel, check, function (v) { vf.setAnswerText(v === '' ? '?' : v); });

    const hintBtn = document.createElement('button');
    hintBtn.className = 'btn btn-ghost btn-hint';
    hintBtn.textContent = '🧱 블록 도움 보기';
    hintBtn.addEventListener('pointerdown', function () {
      S.curFirst = false; /* 도움을 보면 "혼자 힘으로"는 아님 */
      SM.audio.click();
      openHint();
    });
    wrap.append(hintBtn);
    msg('세로셈으로 답을 구해 보세요!');

    function check(v) {
      if (S.lock) return;
      if (v === S.p.answer) correct();
      else {
        if (S.curFirst && needsBorrow(S.p)) {
          vf.showBorrow();
          wrong('받아내림 표시를 잘 보고 다시 해 봐!');
        } else {
          wrong('괜찮아, 천천히 다시 한번!');
        }
        np.clear();
      }
    }
  }

  function needsBorrow(p) { return p.op === '-' && (p.a % 10) < (p.b % 10); }

  /* 세로셈 렌더링 + 받아내림 표시 */
  function buildVform(p) {
    const root = document.createElement('div');
    root.className = 'vform';
    const as = String(p.a), bs = String(p.b);
    const w = Math.max(as.length, bs.length);

    function row(str, op) {
      const r = document.createElement('div');
      r.className = 'vrow';
      const opc = document.createElement('span');
      opc.className = 'vop';
      opc.textContent = op || '';
      r.append(opc);
      const pad = w - str.length;
      for (let i = 0; i < w; i++) {
        const c = document.createElement('span');
        c.className = 'vd';
        c.textContent = i < pad ? '' : str[i - pad];
        r.append(c);
      }
      return r;
    }

    const r1 = row(as, '');
    const r2 = row(bs, p.op === '-' ? '−' : '+');
    const line = document.createElement('div');
    line.className = 'vline';
    const rAns = document.createElement('div');
    rAns.className = 'vrow vans';
    const ansEl = document.createElement('span');
    ansEl.className = 'v-answer';
    ansEl.textContent = '?';
    rAns.append(ansEl);
    root.append(r1, r2, line, rAns);

    let borrowed = false;
    function showBorrow() {
      if (borrowed) return;
      borrowed = true;
      const cells = r1.querySelectorAll('.vd');
      const tensCell = cells[cells.length - 2];
      const onesCell = cells[cells.length - 1];
      if (!tensCell) return;
      /* 십의 자리: 원래 숫자에 줄 긋고 위에 (원래−1) */
      const t = Math.floor(p.a / 10) % 10;
      const orig = tensCell.textContent;
      tensCell.textContent = '';
      const old = document.createElement('span');
      old.className = 'old-digit';
      old.textContent = orig;
      const sup = document.createElement('span');
      sup.className = 'borrow-sup';
      sup.textContent = t - 1;
      tensCell.append(old, sup);
      /* 일의 자리: 작은 1 붙여서 "10+□" 표현 */
      const ten = document.createElement('span');
      ten.className = 'borrow-ten';
      ten.textContent = '1';
      onesCell.prepend(ten);
      SM.audio.crash();
    }

    return {
      el: root,
      showBorrow: showBorrow,
      setAnswerText: function (t) { ansEl.textContent = t; },
    };
  }

  /* 블록 도움 오버레이 (A단계에서 C단계 잠깐 소환) */
  function openHint() {
    const ov = document.createElement('div');
    ov.className = 'overlay';
    const card = document.createElement('div');
    card.className = 'overlay-card';
    card.innerHTML =
      '<div class="overlay-head"><b>🧱 블록 도움</b><button class="btn btn-small" data-close>닫기 ✕</button></div>' +
      '<div class="hint-board mini board"></div>' +
      '<div class="hint-msg"></div>';
    ov.append(card);
    document.body.append(ov);
    card.querySelector('[data-close]').addEventListener('pointerdown', function () { ov.remove(); });
    const hm = card.querySelector('.hint-msg');
    SM.blocks.create(card.querySelector('.hint-board'), {
      a: S.p.a, b: S.p.b, op: S.p.op, skin: 'concrete',
      onMsg: function (t) { hm.textContent = t; },
      onDone: function (r) {
        hm.textContent = '십 ' + r.tens + '개 + 낱개 ' + r.ones + '개! 이제 답을 적어 보세요 😊';
        setTimeout(function () { ov.remove(); }, 1800);
      },
    });
  }

  /* ---------- 콤보/XP ---------- */
  function addCombo(stage) {
    S.combo++;
    let gain = XP_BASE[stage || S.stage];
    if (S.combo >= 2) {
      gain += S.combo * 2;
      SM.audio.combo();
    }
    S.xp += gain;
    updateCombo();
  }

  /* ---------- 정답/오답 공통 ---------- */
  function correct() {
    S.lock = true;
    if (S.curFirst) S.firstTry++;
    setEquation(true);
    const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
    msg(praise);
    if (S.chara) { S.chara.cheer(); S.chara.say(praise); }
    SM.audio.good();
    SM.buzz(50);
    addCombo();
    SM.ui.burst();
    if (SM.arcade) SM.arcade.eggTick(); /* 알 뽑기 진행 */
    S.idx++;

    /* 보스탑: 정답 = 공격! */
    if (S.battle) {
      S.bossHp--;
      S.battle.amigoMount.classList.add('attack');
      setTimeout(function () {
        S.battle.monster.classList.add('hit');
        SM.audio.crash();
        SM.buzz([20, 20, 40]);
        if (S.bossHp <= 0) {
          S.battle.monster.classList.add('defeated');
          msg('보스를 물리쳤다!! 🏆');
        }
      }, 320);
      setTimeout(next, 2000);
      return;
    }
    setTimeout(next, 1600);
  }

  function wrong(t) {
    S.curFirst = false;
    S.combo = 0;
    updateCombo();
    SM.audio.bad();
    if (S.chara) { S.chara.sad(1000); S.chara.say(t || '괜찮아! 다시 해보자!'); }
    /* 보스탑: 오답 = 보스가 돌진! */
    if (S.battle) {
      S.battle.monster.classList.add('lunge');
      SM.buzz([40, 30, 40]);
      setTimeout(function () { if (S.battle) S.battle.monster.classList.remove('lunge'); }, 800);
    }
    const eq = $('equation');
    eq.classList.remove('shake');
    void eq.offsetWidth;
    eq.classList.add('shake');
    if (t) msg(t);
  }

  /* ---------- 세션 종료 ---------- */
  function finish() {
    const total = S.total;
    /* C단계는 먹이기 완주 자체가 목표 (오답 개념 없음) */
    const first = (S.stage === 'C') ? total : S.firstTry;
    const ratio = first / total;
    const stars = ratio >= 1 ? 3 : (ratio >= 0.8 ? 2 : (ratio >= 0.6 ? 1 : 0));
    const cleared = (S.stage === 'A') ? ratio >= 0.8 : true;

    const wasCleared = SM.state.get(S.world, S.stage).cleared;
    const worldWasUnlocked = SM.state.worldUnlocked(S.world + 1);
    SM.state.report(S.world, S.stage, stars, cleared, first, total);
    const newWorld = !worldWasUnlocked && SM.state.worldUnlocked(S.world + 1);
    const newGate = !wasCleared && cleared && S.stage !== 'A';
    const xpResult = SM.state.addXp(S.xp);

    SM.ui.showResult({
      world: S.world, stage: S.stage,
      stars: stars, cleared: cleared,
      first: first, total: total,
      newWorld: newWorld, newGate: newGate,
      xpGain: S.xp, xpResult: xpResult,
    });
  }

  return {
    start: start,
    currentWorld: function () { return S ? S.world : 1; },
  };
})();
