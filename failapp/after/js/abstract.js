/* abstract.js — examath AFTER · A 관문(시험탑)
 * CPA Abstract: 블록 없이 세로셈만. 받아내림은 십의 자리 위 작은 숫자로 표기.
 * 막히면 "받아내림 도움" 버튼으로 스캐폴딩(빌려오기 과정)을 잠깐 소환.
 */
window.Abstract = (() => {

  const pad2 = (n) => String(n).padStart(2, ' ');   // 오른쪽 정렬용(십/일 두 칸)

  function digitsCells(nStr) {
    return nStr.split('').map(ch =>
      `<span class="vd">${ch === ' ' ? '' : ch}</span>`).join('');
  }

  function mount(host, problem, hooks) {
    hooks = hooks || {};
    const onReady = hooks.onReady || function () {};

    const a = problem.a, b = problem.b;
    const borrow = (a % 10) < (b % 10);
    const aTens = Math.floor(a / 10), aOnes = a % 10;

    host.innerHTML =
      '<div class="vsum">' +
        `<div class="vrow vtop">` +
          `<span class="vop"></span>${digitsCells(pad2(a))}` +
          `<span class="vhint vhint-t"></span><span class="vhint vhint-o"></span>` +
        `</div>` +
        `<div class="vrow vbot"><span class="vop">−</span>${digitsCells(pad2(b))}</div>` +
        `<div class="vline"></div>` +
        `<div class="vrow vans"><span class="vop"></span><span class="vd vq">?</span><span class="vd"></span></div>` +
      '</div>' +
      '<div class="ahelp">' +
        (borrow
          ? '<button type="button" class="helpbtn" data-help>🧱 받아내림 도움</button>'
          : '<span class="nohelp">각 자리끼리 그대로 빼요</span>') +
      '</div>';

    // 받아내림 스캐폴딩 토글
    const btn = host.querySelector('[data-help]');
    if (btn) {
      let on = false;
      btn.addEventListener('click', () => {
        on = !on;
        const vs = host.querySelector('.vsum');
        vs.classList.toggle('show-borrow', on);
        // 십의 자리는 1 줄고, 일의 자리는 10 늘어남
        host.querySelector('.vhint-t').textContent = (aTens - 1);
        host.querySelector('.vhint-o').textContent = (aOnes + 10);
        btn.textContent = on ? '🧱 도움 접기' : '🧱 받아내림 도움';
      });
    }

    // 추상 단계는 조작이 없다 → 바로 답 고르기로
    onReady(problem.answer);

    return { destroy() {} };
  }

  return { mount };
})();
