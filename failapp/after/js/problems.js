/* problems.js — examath AFTER
 * 두 자리 뺄셈 문제 생성기 (트랙 A · WORLD 1~3)
 * 교육과정 위계: 받아내림 없음 → 두자리−한자리 받아내림 → 두자리−두자리 받아내림
 */
window.Problems = (() => {
  const WORLDS = {
    1: { title: '초원 마을',   sub: '두 자리 − 한 자리',   badge: '받아내림 없음', borrow: false, twoDigitSub: false },
    2: { title: '시냇가 마을', sub: '두 자리 − 한 자리',   badge: '받아내림 ★',   borrow: true,  twoDigitSub: false },
    3: { title: '언덕 마을',   sub: '두 자리 − 두 자리',   badge: '받아내림',     borrow: true,  twoDigitSub: true  },
  };

  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  // world_id → {a, b, answer, key, world}
  function make(world, prevKey) {
    for (let i = 0; i < 300; i++) {
      let a, b;
      if (world === 1) {
        // 받아내림 없음: 일의 자리 o >= 빼는 수 b
        const t = rnd(1, 9), o = rnd(1, 8);
        a = t * 10 + o;
        b = rnd(1, o);                       // b ≤ o → 받아내림 불필요
      } else if (world === 2) {
        // 두자리 − 한자리, 받아내림 강제: o < b
        const t = rnd(1, 9), o = rnd(0, 5);
        a = t * 10 + o;
        b = rnd(o + 1, 9);                   // b > o → 반드시 받아내림
      } else {
        // 두자리 − 두자리, 일의 자리 받아내림 강제, 십의 자리는 양수 유지(연속 받아내림 회피)
        const bt = rnd(1, 4), bo = rnd(1, 8);
        const at = rnd(bt + 1, 9);           // 윗수 십의 자리 > 아랫수 → 답 양수
        const ao = rnd(0, bo - 1);           // 윗수 일의 자리 < 아랫수 → 받아내림
        a = at * 10 + ao;
        b = bt * 10 + bo;
      }
      const answer = a - b;
      const key = a + '-' + b;
      if (answer < 0) continue;
      if (key === prevKey) continue;
      return { a, b, answer, key, world };
    }
    return { a: 52, b: 7, answer: 45, key: '52-7', world }; // fallback
  }

  // 정답 + 그럴듯한 오답 2개 (총 3개, 섞어서 반환)
  function choices(answer) {
    const set = new Set([answer]);
    // 흔한 오류 후보: ±1(자리 실수), ±10(받아내림 실수), ±2
    const cands = [answer + 10, answer - 10, answer + 1, answer - 1, answer + 2, answer - 2];
    for (const c of cands) {
      if (set.size >= 3) break;
      if (c >= 0) set.add(c);
    }
    const arr = [...set];
    for (let i = arr.length - 1; i > 0; i--) {           // Fisher–Yates
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  return { WORLDS, make, choices };
})();
