/* 수리 마을 — 계단길 (수직선 모델: 계단을 오르내려 정답 칸 찾기)
   아미고가 처음 수(a) 칸에서 출발 → ▲▼로 이동 → 정답 칸에서 ✓
   틀리면 데굴데굴 추락! 출발 칸부터 다시.
   두 자리 빼기(WORLD 3)는 ⏬ 십 점프(−10)로 "십 먼저, 일 나중" 분해를 체득 */
window.SM = window.SM || {};
SM.stairs = (function () {

  function create(container, opts) {
    const answer = opts.a - opts.b;
    const lo = Math.max(0, answer - 2); /* 정답보다 2칸 아래까지 (정답 위치 티 안 나게) */
    const hi = opts.a;
    let cur = opts.a;
    let locked = false;

    const STEP_X = 46, STEP_Y = 30, STEP_W = 66;

    container.innerHTML = '';
    container.classList.add('stairs-wrap');

    const view = el('div', 'stairs-view');
    const track = el('div', 'stair-track');
    view.append(track);
    container.append(view);

    function stepPos(v) {
      const i = v - lo;
      return { x: i * STEP_X, y: -i * STEP_Y };
    }

    for (let v = lo; v <= hi; v++) {
      const p = stepPos(v);
      const s = el('div', 'step');
      s.style.left = p.x + 'px';
      s.style.top = p.y + 'px';
      s.innerHTML = '<span class="step-num">' + v + '</span>';
      if (v === opts.a) s.classList.add('step-start');
      track.append(s);
    }

    /* 계단 위의 아미고 */
    const amigoMount = el('div', 'stair-amigo');
    track.append(amigoMount);
    const amigo = SM.chara.create(amigoMount, { world: opts.world, size: 72 });

    /* 현재 위치 / 내려온 칸 표시 */
    const hud = el('div', 'stair-hud');
    const curLabel = el('div', 'stair-cur');
    const hopLabel = el('div', 'stair-hops');
    hud.append(curLabel, hopLabel);
    container.append(hud);

    /* 이동 버튼 */
    const ctrl = el('div', 'stair-ctrl');
    const btnDown = btn('▼ 한 칸', function () { move(-1); });
    const btnUp = btn('▲ 한 칸', function () { move(1); });
    ctrl.append(btnDown, btnUp);
    if (opts.b >= 10) {
      const btnTen = btn('⏬ 십 점프 −10', function () { move(-10); });
      btnTen.classList.add('btn-ten');
      ctrl.append(btnTen);
    }
    const btnOk = btn('✓ 정답!', check);
    btnOk.classList.add('btn-stair-ok');
    ctrl.append(btnOk);
    container.append(ctrl);

    position(false);
    update();

    function el(t, c) { const e = document.createElement(t); e.className = c; return e; }
    function btn(txt, fn) {
      const b = el('button', 'btn stair-btn');
      b.textContent = txt;
      b.addEventListener('pointerdown', function () { if (!locked) fn(); });
      return b;
    }

    function move(d) {
      const nv = cur + d;
      if (nv < lo || nv > hi) {
        SM.audio.click();
        msg(nv < lo ? '여기가 제일 아래야!' : '여기가 제일 위야!');
        return;
      }
      cur = nv;
      SM.audio.pop();
      SM.buzz(10);
      position(true);
      update();
    }

    function position(animate) {
      const p = stepPos(cur);
      amigoMount.style.transition = animate ? 'left .2s, top .2s' : 'none';
      amigoMount.style.left = (p.x + (STEP_W - 72) / 2) + 'px';
      amigoMount.style.top = (p.y - 64) + 'px';
      /* 카메라가 아미고를 따라감 */
      const camX = view.clientWidth * 0.5 - (p.x + STEP_W / 2);
      const camY = view.clientHeight * 0.62 - p.y;
      track.style.transform = 'translate(' + camX + 'px,' + camY + 'px)';
      amigo.el.classList.remove('hop');
      void amigo.el.offsetWidth;
      amigo.el.classList.add('hop');
    }

    function update() {
      curLabel.textContent = '지금 칸: ' + cur;
      hopLabel.textContent = '내려온 칸: ' + (opts.a - cur) + ' / 목표 ' + opts.b;
    }

    function check() {
      if (locked) return;
      if (cur === answer) {
        locked = true;
        amigo.cheer(2200);
        opts.onCheck(true, cur);
      } else {
        /* 추락! (틀리면 바로 떨어짐 → 출발 칸부터 다시) */
        locked = true;
        SM.audio.fall();
        SM.buzz([30, 30, 80]);
        amigo.sad(1600);
        amigoMount.classList.add('falling');
        msg('아이쿠~ 떨어졌다! 다시 ' + opts.a + '에서 출발!');
        opts.onCheck(false, cur);
        setTimeout(function () {
          amigoMount.classList.remove('falling');
          cur = opts.a;
          position(false);
          update();
          amigo.hungry();
          locked = false;
        }, 1350);
      }
    }

    function msg(t) { if (opts.onMsg) opts.onMsg(t); }
  }

  return { create: create };
})();
