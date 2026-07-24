/* blocks.js — examath AFTER · CPA 조작 엔진
 * 하나의 단계 상태머신(borrow→ones→tens→done)을 두 스킨이 공유:
 *   concrete  = 십모형 막대 + 낱개 정육면체  (C 관문 · 실습장)
 *   pictorial = 십틀(ten-frame) + 점 도식      (P 관문 · 연습장)
 * 숫자는 항상 함께 보여준다(CPA 연결 원칙) — 수식 표기는 app.js 담당.
 */
window.CPA = (() => {

  /* ---------- skins ---------- */
  const dots10 = Array.from({ length: 10 }, () => '<i class="pd"></i>').join('');

  const concrete = {
    fieldClass: 'skin-c',
    words: { ten: '십모형', unit: '낱개', split: '톡! 쳐서 쪼개세요', rmUnit: '빼세요', rmTen: '빼세요' },
    ten: (st, tap, i) => `<span class="rod ${st}${tap ? ' tappable' : ''}" data-t="rod" data-i="${i}"></span>`,
    unit: (st, tap, i) => `<span class="u ${st}${tap ? ' tappable' : ''}" data-t="unit" data-i="${i}"></span>`,
  };

  const pictorial = {
    fieldClass: 'skin-p',
    words: { ten: '십틀', unit: '점', split: '눌러서 10칸을 풀어놓으세요', rmUnit: '지우세요', rmTen: '지우세요' },
    ten: (st, tap, i) => `<span class="tenframe ${st}${tap ? ' tappable' : ''}" data-t="rod" data-i="${i}">${dots10}</span>`,
    unit: (st, tap, i) => `<span class="loose ${st}${tap ? ' tappable' : ''}" data-t="unit" data-i="${i}"></span>`,
  };

  /* ---------- engine ---------- */
  function mount(host, problem, hooks) {
    hooks = hooks || {};
    const skin = hooks.skin || concrete;
    const onStep = hooks.onStep || function () {};
    const onReady = hooks.onReady || function () {};

    const tens0 = Math.floor(problem.a / 10);
    const ones0 = problem.a % 10;
    const subOnes = problem.b % 10;
    const subTens = Math.floor(problem.b / 10);

    const rods = Array.from({ length: tens0 }, () => ({ s: 'idle' }));
    const units = Array.from({ length: ones0 }, () => ({ s: 'idle' }));
    let removedOnes = 0, removedTens = 0, splitDone = false, finished = false;

    const needBorrow = ones0 < subOnes;
    let phase = needBorrow ? 'borrow' : (subOnes > 0 ? 'ones' : (subTens > 0 ? 'tens' : 'done'));

    host.innerHTML =
      `<div class="bfield ${skin.fieldClass}">` +
        '<div class="brods" data-zone="rods"></div>' +
        '<div class="barrow">➜</div>' +
        '<div class="bunits" data-zone="units"></div>' +
      '</div>' +
      '<div class="binstruct"></div>';
    const rodsEl = host.querySelector('.brods');
    const unitsEl = host.querySelector('.bunits');
    const arrowEl = host.querySelector('.barrow');
    const instrEl = host.querySelector('.binstruct');

    const liveUnits = () => units.filter(u => u.s !== 'removed').length;
    const liveTens = () => rods.filter(r => r.s === 'idle').length;

    function instruction() {
      const w = skin.words;
      if (phase === 'borrow') return `${w.unit}가 모자라요. <b>${w.ten}</b> 하나를 ${w.split}`;
      if (phase === 'ones') return `<b>${w.unit} ${subOnes}개</b>를 ${w.rmUnit} <span class="cnt">(${removedOnes}/${subOnes})</span>`;
      if (phase === 'tens') return `<b>${w.ten} ${subTens}개</b>를 ${w.rmTen} <span class="cnt">(${removedTens}/${subTens})</span>`;
      return '다 됐어요! 👏';
    }

    function draw() {
      const rodTap = (phase === 'borrow' || phase === 'tens');
      const unitTap = (phase === 'ones');
      rodsEl.innerHTML = rods.map((r, i) => skin.ten(r.s, rodTap && r.s === 'idle', i)).join('');
      unitsEl.innerHTML = units.map((u, i) => skin.unit(u.s, unitTap && u.s !== 'removed', i)).join('');
      arrowEl.classList.toggle('on', splitDone || phase === 'borrow');
      instrEl.innerHTML = instruction();
      onStep(phase, { tens: liveTens(), units: liveUnits() });
    }

    function finishIfDone() {
      if (phase !== 'done' || finished) return;
      finished = true;
      const answer = liveTens() * 10 + liveUnits();
      draw();
      onReady(answer);
    }

    function tapRod(i) {
      const r = rods[i];
      if (r.s !== 'idle') return;
      if (phase === 'borrow') {
        r.s = 'split';
        for (let k = 0; k < 10; k++) units.push({ s: 'fresh' });
        splitDone = true;
        hooks.sound && hooks.sound('crack');
        phase = subOnes > 0 ? 'ones' : (subTens > 0 ? 'tens' : 'done');
        draw(); finishIfDone();
      } else if (phase === 'tens') {
        r.s = 'removed';
        removedTens++;
        hooks.sound && hooks.sound('tap');
        if (removedTens >= subTens) phase = 'done';
        draw(); finishIfDone();
      }
    }
    function tapUnit(i) {
      if (phase !== 'ones') return;
      const u = units[i];
      if (u.s === 'removed') return;
      u.s = 'removed';
      removedOnes++;
      hooks.sound && hooks.sound('tap');
      if (removedOnes >= subOnes) phase = subTens > 0 ? 'tens' : 'done';
      draw(); finishIfDone();
    }
    function onClick(e) {
      const el = e.target.closest('[data-t]');
      if (!el || finished) return;
      const i = +el.dataset.i;
      if (el.dataset.t === 'rod') tapRod(i); else tapUnit(i);
    }
    host.addEventListener('click', onClick);

    draw();
    finishIfDone();
    return { destroy() { host.removeEventListener('click', onClick); } };
  }

  // C 관문 하위호환
  const Blocks = { mount: (host, p, hooks) => mount(host, p, Object.assign({ skin: concrete }, hooks)) };
  window.Blocks = Blocks;

  return { mount, skins: { concrete, pictorial } };
})();
