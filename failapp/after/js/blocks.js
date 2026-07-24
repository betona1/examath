/* blocks.js — examath AFTER · 게임의 심장
 * CPA Concrete: 십모형(파란 막대) + 낱개(호박 정육면체)로 뺄셈을 손으로 조작.
 *
 * 단계(phase) 가이드:
 *   borrow → 낱개가 부족하면 십모형 하나를 탭 → "쨍그랑" 낱개 10개로 쪼개짐
 *   ones   → 낱개 (빼는 수의 일의 자리)개를 탭해서 제거
 *   tens   → 십모형 (빼는 수의 십의 자리)개를 탭해서 제거   (WORLD 3에서만)
 *   done   → 남은 블록 = 정답. onReady(정답) 호출.
 *
 * 항상 숫자와 함께 보여주는 것은 app.js가 담당(CPA 연결 원칙).
 */
window.Blocks = (() => {

  function mount(host, problem, hooks) {
    hooks = hooks || {};
    const onStep  = hooks.onStep  || function () {};
    const onReady = hooks.onReady || function () {};

    const tens0   = Math.floor(problem.a / 10);
    const ones0   = problem.a % 10;
    const subOnes = problem.b % 10;
    const subTens = Math.floor(problem.b / 10);

    // 모델
    const rods  = Array.from({ length: tens0 }, () => ({ s: 'idle' }));  // s: idle|split|removed
    const units = Array.from({ length: ones0 }, () => ({ s: 'idle' }));  // s: idle|fresh|removed
    let removedOnes = 0, removedTens = 0, splitDone = false, finished = false;

    const needBorrow = ones0 < subOnes;
    let phase = needBorrow ? 'borrow' : (subOnes > 0 ? 'ones' : (subTens > 0 ? 'tens' : 'done'));

    // DOM
    host.innerHTML =
      '<div class="bfield">' +
        '<div class="brods" data-zone="rods"></div>' +
        '<div class="barrow">➜</div>' +
        '<div class="bunits" data-zone="units"></div>' +
      '</div>' +
      '<div class="binstruct"></div>';
    const rodsEl  = host.querySelector('.brods');
    const unitsEl = host.querySelector('.bunits');
    const arrowEl = host.querySelector('.barrow');
    const instrEl = host.querySelector('.binstruct');

    const liveUnits = () => units.filter(u => u.s !== 'removed').length;   // 남은 낱개 표시용
    const liveTens  = () => rods.filter(r => r.s === 'idle').length;

    function instruction() {
      if (phase === 'borrow')
        return '낱개가 모자라요. <b>파란 막대</b>를 톡! 쳐서 쪼개세요';
      if (phase === 'ones')
        return `<b>낱개 ${subOnes}개</b>를 빼세요 <span class="cnt">(${removedOnes}/${subOnes})</span>`;
      if (phase === 'tens')
        return `<b>십모형 ${subTens}개</b>를 빼세요 <span class="cnt">(${removedTens}/${subTens})</span>`;
      return '다 됐어요! 👏';
    }

    function draw() {
      const rodTappable  = (phase === 'borrow' || phase === 'tens');
      const unitTappable = (phase === 'ones');
      rodsEl.innerHTML = rods.map((r, i) => {
        const tap = rodTappable && r.s === 'idle' ? ' tappable' : '';
        return `<span class="rod ${r.s}${tap}" data-t="rod" data-i="${i}"></span>`;
      }).join('');
      unitsEl.innerHTML = units.map((u, i) => {
        const tap = unitTappable && u.s !== 'removed' ? ' tappable' : '';
        return `<span class="u ${u.s}${tap}" data-t="unit" data-i="${i}"></span>`;
      }).join('');
      arrowEl.classList.toggle('on', splitDone || phase === 'borrow');
      instrEl.innerHTML = instruction();
      onStep(phase, { tens: liveTens(), units: liveUnits() });
    }

    function advanceAfterOnes() {
      phase = subTens > 0 ? 'tens' : 'done';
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
      if (removedOnes >= subOnes) advanceAfterOnes();
      draw(); finishIfDone();
    }

    function onClick(e) {
      const el = e.target.closest('[data-t]');
      if (!el || finished) return;
      const i = +el.dataset.i;
      if (el.dataset.t === 'rod') tapRod(i);
      else tapUnit(i);
    }
    host.addEventListener('click', onClick);

    draw();
    finishIfDone(); // 혹시 처음부터 뺄 게 없는 경우 방지

    return { destroy() { host.removeEventListener('click', onClick); } };
  }

  return { mount };
})();
