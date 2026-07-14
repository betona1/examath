/* 수리 마을 — 진행 저장(localStorage) & 해금 규칙 */
window.SM = window.SM || {};
SM.state = (function () {
  const KEY = 'surimaeul_v1';
  let data = load();

  function fresh() { return { progress: {}, log: [], xp: 0, eggProg: 0, pets: [], superPass: 100 }; }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && d.progress) {
        /* 구버전 저장분 호환 */
        if (typeof d.xp !== 'number') d.xp = 0;
        if (typeof d.eggProg !== 'number') d.eggProg = 0;
        if (!Array.isArray(d.pets)) d.pets = [];
        if (typeof d.superPass !== 'number') d.superPass = 100;
        return d;
      }
      return fresh();
    } catch (e) { return fresh(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* 저장 불가 환경 */ }
  }

  function rec(w, s) {
    data.progress[w] = data.progress[w] || {};
    data.progress[w][s] = data.progress[w][s] || { stars: 0, cleared: false, plays: 0 };
    return data.progress[w][s];
  }
  function get(w, s) {
    return (data.progress[w] && data.progress[w][s]) || { stars: 0, cleared: false, plays: 0 };
  }

  /* 세션 결과 기록 */
  function report(w, s, stars, cleared, firstTry, total) {
    const r = rec(w, s);
    r.plays++;
    r.stars = Math.max(r.stars, stars);
    if (cleared) r.cleared = true;
    data.log.push({ ts: Date.now(), world: w, stage: s, firstTry: firstTry, total: total, stars: stars });
    if (data.log.length > 200) data.log = data.log.slice(-200);
    save();
  }

  /* 해금 규칙: C는 항상, P는 C통과 후, A는 P통과 후. 다음 월드는 A(시험탑) 통과 후 */
  function stageUnlocked(w, s) {
    if (!worldUnlocked(w)) return false;
    if (s === 'C') return true;
    if (s === 'P') return get(w, 'C').cleared;
    if (s === 'A') return get(w, 'P').cleared;
    return false;
  }
  function worldUnlocked(w) {
    if (w === 1) return true;
    return get(w - 1, 'A').cleared;
  }
  function worldStars(w) {
    return ['C', 'P', 'A'].reduce(function (n, s) { return n + get(w, s).stars; }, 0);
  }
  function reset() { data = fresh(); save(); }

  /* XP·레벨 (100XP = 1레벨) */
  const XP_PER_LEVEL = 100;
  function level() { return Math.floor(data.xp / XP_PER_LEVEL) + 1; }
  function addXp(n) {
    const before = level();
    data.xp += n;
    save();
    return {
      xp: data.xp,
      level: level(),
      leveledUp: level() > before,
      into: data.xp % XP_PER_LEVEL,
      need: XP_PER_LEVEL,
    };
  }
  function xpInfo() { return { xp: data.xp, level: level(), into: data.xp % XP_PER_LEVEL, need: XP_PER_LEVEL }; }

  /* 알 뽑기: 정답 8개 = 알 1개 부화 → 펫 수집 (펫 종류는 arcade.js의 PETS) */
  const EGG_NEED = 8, PET_COUNT = 8;
  function addEgg() {
    data.eggProg++;
    const out = { prog: data.eggProg, need: EGG_NEED };
    if (data.eggProg >= EGG_NEED) {
      data.eggProg = 0;
      out.prog = 0;
      const pool = [];
      for (let i = 0; i < PET_COUNT; i++) if (data.pets.indexOf(i) < 0) pool.push(i);
      if (pool.length) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        data.pets.push(pick);
        out.hatched = pick;
      } else {
        data.xp += 30; /* 도감 완성 후엔 보너스 XP */
        out.bonus = true;
      }
    }
    save();
    return out;
  }
  function eggInfo() { return { prog: data.eggProg, need: EGG_NEED, pets: data.pets.slice() }; }

  /* 🎫 아빠 슈퍼패스: 점검 문제 건너뛰기 (총 100장) */
  function passLeft() { return data.superPass; }
  function usePass() {
    if (data.superPass <= 0) return -1;
    data.superPass--;
    save();
    return data.superPass;
  }

  return {
    get: get, report: report,
    stageUnlocked: stageUnlocked, worldUnlocked: worldUnlocked, worldStars: worldStars,
    reset: reset, addXp: addXp, xpInfo: xpInfo,
    addEgg: addEgg, eggInfo: eggInfo,
    passLeft: passLeft, usePass: usePass,
    get log() { return data.log; },
  };
})();
