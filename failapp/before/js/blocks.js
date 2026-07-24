/* 수리 마을 — 블록 보드 (CPA의 심장: "십 쪼개기" 인터랙션)
   skin: 'concrete'(실물 블록) | 'pictorial'(그림: ✕표시로 기록)
   feedMode: 뺄셈 = 아미고에게 먹이 주기 (블록이 캐릭터 입으로 날아감)
     - opts.flyTo: 먹이가 날아갈 대상 요소 / opts.onFed: 냠 했을 때 / opts.onCount: 진행 상황
   op '-': 십 막대 빼기 → 낱개 빼기, 낱개 부족 시 십 막대를 눌러 10개로 쪼갬
   op '+': 트레이의 블록을 눌러 일의 자리로 옮김 (곱셈 트랙 대비 유지) */
window.SM = window.SM || {};
SM.blocks = (function () {

  function create(container, opts) {
    const st = {
      needTens: opts.op === '-' ? Math.floor(opts.b / 10) : 0,
      needOnes: opts.op === '-' ? opts.b % 10 : opts.b,
      doneTens: 0,
      doneOnes: 0,
      finished: false,
    };
    const feed = !!opts.feedMode;

    container.innerHTML = '';
    container.classList.remove('skin-concrete', 'skin-pictorial');
    container.classList.add('board', 'skin-' + opts.skin);

    const cols = el('div', 'board-cols');
    const colT = el('div', 'col col-tens');
    const colO = el('div', 'col col-ones');
    const titleT = el('div', 'col-title'); titleT.textContent = '십의 자리';
    const titleO = el('div', 'col-title'); titleO.textContent = '일의 자리';
    const zoneT = el('div', 'zone zone-tens');
    const zoneO = el('div', 'zone zone-ones');
    const cntT = el('div', 'col-count');
    const cntO = el('div', 'col-count');
    colT.append(titleT, zoneT, cntT);
    colO.append(titleO, zoneO, cntO);
    cols.append(colT, colO);
    container.append(cols);

    /* 트레이 (feedMode에서는 캐릭터가 대신함) */
    let trayLabel = null, trayZone = null;
    if (!opts.noTray) {
      const tray = el('div', 'tray');
      trayLabel = el('div', 'tray-label');
      trayZone = el('div', 'tray-zone');
      tray.append(trayLabel, trayZone);
      container.append(tray);
    }

    /* 덧셈: 더할 블록을 트레이에 준비 */
    if (opts.op === '+' && trayZone) {
      for (let i = 0; i < opts.b; i++) {
        const c = el('div', 'cube tray-cube');
        c.addEventListener('pointerdown', function () { addOne(c); });
        trayZone.append(c);
      }
    }

    /* 처음 수(a)를 십/낱개 블록으로 배치 */
    for (let i = 0; i < Math.floor(opts.a / 10); i++) zoneT.append(makeRod());
    for (let i = 0; i < opts.a % 10; i++) zoneO.append(makeCube());
    update();

    function el(tag, cls) { const e = document.createElement(tag); e.className = cls; return e; }

    function makeRod() {
      const r = el('div', 'rod');
      for (let i = 0; i < 10; i++) r.append(el('div', 'rod-seg'));
      r.addEventListener('pointerdown', function () { onRodTap(r); });
      return r;
    }
    function makeCube() {
      const c = el('div', 'cube');
      c.addEventListener('pointerdown', function () { removeOne(c); });
      return c;
    }

    function liveOnes() { return zoneO.querySelectorAll('.cube:not(.gone):not(.leaving):not(.fly-feed)').length; }
    function liveTens() { return zoneT.querySelectorAll('.rod:not(.gone):not(.breaking):not(.leaving):not(.fly-feed)').length; }
    function busy(node) {
      return node.classList.contains('gone') || node.classList.contains('breaking') ||
             node.classList.contains('leaving') || node.classList.contains('fly-feed');
    }

    /* 블록이 캐릭터 입으로 날아감 */
    function flyToEl(node) {
      const r1 = node.getBoundingClientRect();
      const r2 = opts.flyTo.getBoundingClientRect();
      node.style.setProperty('--fx', (r2.left + r2.width / 2 - (r1.left + r1.width / 2)) + 'px');
      node.style.setProperty('--fy', (r2.top + r2.height / 2 - (r1.top + r1.height / 2)) + 'px');
      node.classList.add('fly-feed');
      setTimeout(function () {
        node.remove();
        if (opts.onFed) opts.onFed();
      }, 430);
    }

    /* 십 막대 탭: (1) 십끼리 빼는 중이면 통째로 (2) 아니면 낱개 10개로 쪼개기 */
    function onRodTap(r) {
      if (st.finished || opts.op !== '-') return;
      if (busy(r)) return;

      if (st.doneTens < st.needTens) { // 십의 자리 빼기 (WORLD 3)
        st.doneTens++;
        if (feed) SM.audio.chomp(); else SM.audio.pop();
        if (opts.skin === 'pictorial') {
          r.classList.add('gone');
        } else if (opts.flyTo) {
          flyToEl(r);
        } else {
          r.classList.add('leaving');
          setTimeout(function () { r.remove(); if (trayZone) trayZone.append(el('div', 'mini-rod')); }, 250);
        }
        update();
        checkDone();
        return;
      }

      /* 쪼개기: 낱개가 모자랄 때만 (받아내림의 필요성을 체감시키는 규칙) */
      const remainOnes = st.needOnes - st.doneOnes;
      if (remainOnes <= liveOnes()) {
        wiggle(r);
        SM.audio.click();
        msg(feed ? '낱개가 아직 있잖아~ 낱개 먼저 냠!' : '낱개가 아직 충분해요! 낱개 블록을 눌러서 빼요.');
        return;
      }
      SM.audio.crash();
      if (SM.ui && SM.ui.shakeScreen) SM.ui.shakeScreen();
      if (opts.skin === 'pictorial') {
        r.classList.add('gone', 'split-gone');
      } else {
        r.classList.add('breaking');
        setTimeout(function () { r.remove(); }, 400);
      }
      for (let i = 0; i < 10; i++) {
        const c = makeCube();
        c.classList.add('pop-in');
        c.style.animationDelay = (i * 45) + 'ms';
        zoneO.append(c);
      }
      update();
      msg(feed ? '쨍그랑! 이제 먹기 좋은 크기야! 냠냠 🍴' : '쨍그랑! 십 1개가 낱개 10개로 변신! ✨');
    }

    /* 낱개 탭: 하나 빼기(먹이기) */
    function removeOne(c) {
      if (st.finished || opts.op !== '-') return;
      if (busy(c)) return;
      if (st.doneOnes >= st.needOnes) return;
      st.doneOnes++;
      if (feed) SM.audio.chomp(); else SM.audio.pop();
      if (opts.skin === 'pictorial') {
        c.classList.add('gone');
      } else if (opts.flyTo) {
        flyToEl(c);
      } else {
        c.classList.add('leaving');
        setTimeout(function () { c.remove(); if (trayZone) trayZone.append(el('div', 'cube mini-cube')); }, 250);
      }
      update();
      checkDone();
    }

    /* 덧셈: 트레이 → 일의 자리 */
    function addOne(c) {
      if (st.finished || opts.op !== '+') return;
      st.doneOnes++;
      SM.audio.pop();
      c.remove();
      const n = makeCube();
      n.classList.add('pop-in');
      zoneO.append(n);
      update();
      checkDone();
    }

    function wiggle(elm) {
      elm.classList.remove('wiggle');
      void elm.offsetWidth;
      elm.classList.add('wiggle');
    }

    function update() {
      const t = liveTens(), o = liveOnes();
      cntT.textContent = t + '개 = ' + (t * 10);
      cntO.textContent = o + '개';

      if (trayLabel) {
        if (opts.op === '-') {
          const parts = [];
          if (st.needTens > 0) parts.push('십 ' + st.doneTens + '/' + st.needTens + '개');
          parts.push('낱개 ' + st.doneOnes + '/' + st.needOnes + '개');
          trayLabel.textContent = st.finished ? '다 뺐어요! 🎉' : '뺀 것: ' + parts.join(' · ');
        } else {
          trayLabel.textContent = st.finished ? '다 더했어요! 🎉' : '더할 블록: ' + (st.needOnes - st.doneOnes) + '개 남음';
        }
      }
      if (opts.onCount) {
        opts.onCount({
          doneTens: st.doneTens, needTens: st.needTens,
          doneOnes: st.doneOnes, needOnes: st.needOnes,
          finished: st.finished,
        });
      }

      /* 안내 메시지 + 십 막대 반짝임 */
      let needPulse = false;
      if (!st.finished) {
        if (opts.op === '-') {
          const remainT = st.needTens - st.doneTens;
          const remainO = st.needOnes - st.doneOnes;
          if (remainT > 0) {
            needPulse = true;
            msg(feed ? '십 막대 통째로 ' + remainT + '개 먹고 싶어! 꿀꺽~' : '십 막대를 눌러서 ' + remainT + '개를 빼요!');
          } else if (remainO > o) {
            needPulse = true;
            msg(feed ? '십 막대는 너무 커! 눌러서 쪼개 줘~ 👆' : '낱개가 모자라요! 십 막대를 눌러 쪼개 보세요 👆');
          } else if (remainO > 0) {
            msg(feed ? '낱개 ' + remainO + '개만 더 먹으면 배불러~' : '낱개를 눌러서 ' + remainO + '개를 빼요!');
          }
        } else {
          msg('아래 트레이의 블록을 눌러 ' + (st.needOnes - st.doneOnes) + '개를 더해요!');
        }
      }
      zoneT.querySelectorAll('.rod:not(.gone):not(.breaking):not(.leaving):not(.fly-feed)').forEach(function (r) {
        r.classList.toggle('pulse', needPulse);
      });

      if (opts.onUpdate) opts.onUpdate({ tens: t, ones: o });
    }

    function checkDone() {
      if (!st.finished && st.doneTens >= st.needTens && st.doneOnes >= st.needOnes) {
        st.finished = true;
        update();
        setTimeout(function () {
          if (opts.onDone) opts.onDone({ tens: liveTens(), ones: liveOnes() });
        }, feed ? 550 : 380);
      }
    }

    function msg(text) { if (opts.onMsg) opts.onMsg(text); }
  }

  return { create: create };
})();
