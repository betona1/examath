/* 수리 마을 — 구름 점프 (두들점프 스타일 실시간 액션, 난이도 중·상 하늘길)
   아미고가 자동으로 통통 튀어오름 → ◀▶(또는 화면 좌우 터치)로 조종
   층마다 구름 3개(정답 1 + 함정 2): 정답 착지 = 단단해지고 위로!
   함정 착지 = 펑! 뚫고 추락 (아래 단단한 구름이나 바닥까지) */
window.SM = window.SM || {};
SM.clouds = (function () {

  function R(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function create(container, opts) {
    /* opts: {world, layers, onEquation(p, idx, solvedAgain), onLayer(ok, firstTry), onMsg, onSummit} */
    const problems = [];
    let prev = null;
    for (let i = 0; i < opts.layers; i++) {
      const p = SM.problems.gen(opts.world, prev);
      prev = p;
      problems.push(p);
    }

    const GROUND_Y = 250, LY = 118, COLS = [18, 50, 82];
    /* 아이 손 기준: 점프 낮게(153px, 층 간격 118+여유), 체공 길게(~1초) */
    const GRAV = 0.34, JUMP = -10.2, SPEED = 1.05;
    let li = 0, firstTryLayer = true, done = false, allSolved = false;
    const solved = [];

    container.innerHTML = '';
    container.classList.add('clouds-wrap');
    const view = el('div', 'clouds-view');
    const track = el('div', 'clouds-track');
    track.style.transition = 'none';
    view.append(track);
    container.append(view);

    const ground = el('div', 'cloud-ground');
    ground.style.top = GROUND_Y + 'px';
    track.append(ground);

    /* 층별 구름 */
    const cloudsArr = [];
    problems.forEach(function (p, i) {
      const vals = makeOptions(p);
      const order = shuffle([0, 1, 2]);
      vals.forEach(function (val, j) {
        const c = el('div', 'cloud');
        const x = COLS[order[j]];
        const y = GROUND_Y - (i + 1) * LY;
        c.style.left = x + '%';
        c.style.top = y + 'px';
        c.style.animationDelay = (Math.random() * 2.4).toFixed(2) + 's';
        c.innerHTML = '<span class="cloud-num">' + val + '</span>';
        track.append(c);
        cloudsArr.push({ el: c, val: val, layer: i, x: x, y: y, broken: false, faded: false, summit: false });
      });
    });

    /* 정상 */
    const summitEl = el('div', 'cloud cloud-summit');
    const summitY = GROUND_Y - (opts.layers + 1) * LY;
    summitEl.style.left = '50%';
    summitEl.style.top = summitY + 'px';
    summitEl.innerHTML = '<span class="cloud-num">🚩</span>';
    track.append(summitEl);
    cloudsArr.push({ el: summitEl, val: null, layer: opts.layers, x: 50, y: summitY, broken: false, faded: false, summit: true });

    /* 아미고 */
    const amigoMount = el('div', 'cloud-amigo cloud-amigo-live');
    track.append(amigoMount);
    const amigo = SM.chara.create(amigoMount, { world: opts.world, size: 70 });
    amigo.hungry();

    /* 조종: 버튼 꾹 + 화면 좌우 터치 */
    let dir = 0;
    const ctrl = el('div', 'stair-ctrl');
    ctrl.append(holdBtn('◀ 왼쪽', -1), holdBtn('오른쪽 ▶', 1));
    container.append(ctrl);
    view.addEventListener('pointerdown', function (e) {
      const r = view.getBoundingClientRect();
      dir = (e.clientX < r.left + r.width / 2) ? -1 : 1;
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      view.addEventListener(ev, function () { dir = 0; });
    });

    function holdBtn(txt, d) {
      const b = el('button', 'btn stair-btn');
      b.textContent = txt;
      b.addEventListener('pointerdown', function () { dir = d; });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
        b.addEventListener(ev, function () { dir = 0; });
      });
      return b;
    }

    /* 물리 상태 */
    let ax = 50, ay = GROUND_Y, vy = 0, camY = 0;

    startLayer();
    renderPos(true);
    requestAnimationFrame(loop);

    function el(t, c) { const e = document.createElement(t); e.className = c || ''; return e; }

    /* 보기 3개: 정답 + 거꾸로 빼기 오류 + 근처 수 */
    function makeOptions(p) {
      const set = [p.answer];
      const oa = p.a % 10, ob = p.b % 10;
      if (oa < ob) {
        const rev = Math.floor(p.a / 10) * 10 - Math.floor(p.b / 10) * 10 + (ob - oa);
        if (rev >= 0 && set.indexOf(rev) < 0) set.push(rev);
      }
      let guard = 0;
      while (set.length < 3 && guard++ < 40) {
        const v = p.answer + (Math.random() < 0.5 ? -1 : 1) * R(1, 4);
        if (v >= 0 && set.indexOf(v) < 0) set.push(v);
      }
      return shuffle(set.slice(0, 3));
    }

    function startLayer(again) {
      cloudsArr.forEach(function (c) {
        if (!c.summit) c.el.classList.toggle('cloud-active', c.layer === li && !c.faded && !c.broken);
      });
      if (li < opts.layers && opts.onEquation) opts.onEquation(problems[li], li, !!solved[li]);
      if (again) msg('좌우로 움직여 정답 구름에 착지!');
    }

    /* ---------- 게임 루프 (한 프레임 = step) ---------- */
    function step() {
      ax = Math.max(5, Math.min(95, ax + dir * SPEED));
      const oldAy = ay;
      vy += GRAV;
      ay += vy;

      if (vy > 0) checkLanding(oldAy);
      if (ay >= GROUND_Y) { ay = GROUND_Y; bounce(); }

      renderPos();
    }
    function loop() {
      if (!view.isConnected || done) return; /* 화면 이탈/종료 시 자동 정지 */
      step();
      requestAnimationFrame(loop);
    }

    let lastBaseY = GROUND_Y; /* 마지막으로 밟은 곳 (테스트/디버그용) */
    function bounce() {
      lastBaseY = ay;
      vy = JUMP;
      amigo.el.classList.remove('hop');
      void amigo.el.offsetWidth;
      amigo.el.classList.add('hop');
    }

    function checkLanding(oldAy) {
      for (let k = 0; k < cloudsArr.length; k++) {
        const c = cloudsArr[k];
        if (c.broken || c.faded) continue;
        if (c.summit && !allSolved) continue;
        if (!c.summit && c.layer > li) continue; /* 아직 못 가는 층 */
        /* 이번 프레임에 구름 윗면을 통과했나 + 가로로 겹치나 */
        if (oldAy <= c.y && ay >= c.y && Math.abs(ax - c.x) < 11) {
          land(c);
          return;
        }
      }
    }

    function land(c) {
      ay = c.y;
      if (c.summit) {
        /* 정상 도착! */
        done = true;
        renderPos();
        amigo.cheer(2600);
        SM.buzz([40, 60, 40]);
        opts.onSummit();
        return;
      }
      if (c.layer === li && !solved[li]) {
        if (c.val === problems[li].answer) {
          /* 정답 구름! */
          c.el.classList.add('cloud-solid');
          cloudsArr.forEach(function (o) {
            if (o.layer === c.layer && o !== c) { o.faded = true; o.el.classList.add('cloud-fade'); }
          });
          solved[li] = true;
          SM.audio.good();
          SM.buzz(40);
          SM.ui.burst();
          opts.onLayer(true, firstTryLayer);
          firstTryLayer = true;
          li++;
          if (li >= opts.layers) {
            allSolved = true;
            msg('마지막이야! 정상 🚩 구름까지 올라가!');
          } else {
            startLayer();
          }
          bounce();
          return;
        }
        /* 함정 구름! 펑! — 뚫고 추락 */
        c.broken = true;
        c.el.classList.add('poof');
        SM.audio.fall();
        SM.buzz([30, 30, 90]);
        amigo.sad(1500);
        firstTryLayer = false;
        opts.onLayer(false, false);
        msg('펑! 함정 구름이야! 으아아~ 🍃');
        /* vy 유지 → 그대로 낙하 */
        return;
      }
      /* 단단한 구름(이미 푼 층) → 그냥 통통 */
      SM.audio.click();
      bounce();
    }

    function renderPos(instant) {
      amigoMount.style.left = ax + '%';
      amigoMount.style.top = (ay - 62) + 'px';
      const target = view.clientHeight * 0.6 - (ay - 62);
      camY = instant ? target : camY + (target - camY) * 0.12;
      track.style.transform = 'translateY(' + Math.max(0, camY) + 'px)';
    }

    function msg(t) { if (opts.onMsg) opts.onMsg(t); }

    /* 테스트/디버그용 훅 */
    const api = {
      steer: function (d) { dir = d; },
      step: function (n) { for (let i = 0; i < (n || 1) && !done; i++) step(); }, /* 수동 프레임 진행 */
      get x() { return ax; },
      get y() { return ay; },
      get baseY() { return lastBaseY; },
      get layer() { return li; },
      get done() { return done; },
    };
    SM.clouds.debug = api;
    return api;
  }

  return { create: create };
})();
