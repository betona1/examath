/* 수리 마을 — 월드 정의 & 문제 생성기
   CLAUDE.md §4 문제 생성 규칙:
   - 결과 항상 0 이상 / 월드별 자릿수 제한 / 직전 문제 반복 금지
   - WORLD 2·3: 받아내림 강제 (해당 자리 윗수 < 아랫수) */
window.SM = window.SM || {};
SM.problems = (function () {
  function R(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  /* WORLD 1: 두 자리 − 한 자리, 받아내림 없음 (뺄셈 몸풀기)
     ※ 덧셈은 아이들이 대부분 해내므로 MVP는 뺄셈에 집중
     ※ −1, −2 같은 시시한 문제 금지: 빼는 수 최소 3 */
  function w1() {
    const oa = R(4, 9), b = R(3, oa - 1), t = R(1, 9);
    const a = t * 10 + oa;
    return { a: a, b: b, op: '-', answer: a - b };
  }

  /* WORLD 2: 두 자리 − 한 자리, 받아내림 강제 ★핵심
     ※ 빼는 수는 4~9로 큼직하게 (40−1 같은 문제 방지) */
  function w2() {
    const oa = R(0, 7), b = R(Math.max(oa + 1, 4), 9), t = R(2, 9);
    const a = t * 10 + oa;
    return { a: a, b: b, op: '-', answer: a - b };
  }

  /* WORLD 3: 두 자리 − 두 자리, 받아내림 강제 */
  function w3() {
    const oa = R(0, 8), ob = R(oa + 1, 9);
    const t = R(2, 9), s = R(1, t - 1);
    const a = t * 10 + oa, b = s * 10 + ob;
    return { a: a, b: b, op: '-', answer: a - b };
  }

  const gens = { 1: w1, 2: w2, 3: w3 };

  function gen(world, prev) {
    let p, guard = 0;
    do {
      p = gens[world]();
      guard++;
    } while (prev && p.a === prev.a && p.b === prev.b && p.op === prev.op && guard < 30);
    return p;
  }

  const WORLDS = [
    { id: 1, name: '초원 마을', emoji: '🌾', desc: '뺄셈 몸풀기 (받아내림 없음)', grade: '1학년', form: '꼬마 모험가' },
    { id: 2, name: '쪼개기 숲', emoji: '🌲', desc: '십을 쪼개요! 받아내림 첫 모험', grade: '2학년', form: '숲 요정' },
    { id: 3, name: '바위산', emoji: '⛰️', desc: '두 자리끼리 뺄셈 (받아내림)', grade: '2학년', form: '아기 용' },
  ];

  /* CPA 3단계 = 3개 관문 (문제 수는 단계별 집중 시간 고려) */
  const STAGES = [
    { id: 'C', name: '실습장', emoji: '🧱', desc: '블록으로 만져 보기', count: 3 },
    { id: 'P', name: '하늘길', emoji: '☁️', desc: '계단·구름을 점프해 정답으로!', count: 4 },
    { id: 'A', name: '보스탑', emoji: '👾', desc: '세로셈으로 보스 대결!', count: 5 },
  ];

  /* 보기 n개 생성: 정답 + 대표 오류(거꾸로 빼기) + 근처 수 */
  function options(p, n) {
    n = n || 3;
    const set = [p.answer];
    const oa = p.a % 10, ob = p.b % 10;
    if (oa < ob) {
      const rev = Math.floor(p.a / 10) * 10 - Math.floor(p.b / 10) * 10 + (ob - oa);
      if (rev >= 0 && set.indexOf(rev) < 0) set.push(rev);
    }
    let guard = 0;
    while (set.length < n && guard++ < 60) {
      const v = p.answer + (Math.random() < 0.5 ? -1 : 1) * R(1, 5);
      if (v >= 0 && set.indexOf(v) < 0) set.push(v);
    }
    /* 섞기 */
    for (let i = set.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = set[i]; set[i] = set[j]; set[j] = t;
    }
    return set.slice(0, n);
  }

  return { gen: gen, options: options, WORLDS: WORLDS, STAGES: STAGES };
})();
