/* state.js — examath AFTER
 * localStorage 진행 저장: XP · 스트릭 · 월드별 C/P/A 관문 진행
 * 위계: 각 WORLD는 C(실습장)→P(연습장)→A(시험탑) 3관문.
 *       C통과→P해금, P통과→A해금, A통과→다음 WORLD 해금.
 * 무벌칙: 저장은 성취(관문 통과)만.
 */
window.Store = (() => {
  const KEY = 'examath_after_v2';
  const GATES = ['C', 'P', 'A'];
  const WORLDS = [1, 2, 3];

  const dayStr = (d) => {
    const t = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return t.toISOString().slice(0, 10);
  };
  const today = () => dayStr(new Date());
  const yesterday = () => dayStr(new Date(Date.now() - 864e5));

  function freshProgress() {
    const p = {};
    WORLDS.forEach(w => { p[w] = { C: false, P: false, A: false }; });
    return p;
  }
  function fresh() {
    return { xp: 0, streakDays: 0, lastPlay: null, progress: freshProgress() };
  }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (!raw) return fresh();
      const s = Object.assign(fresh(), raw);
      // progress 무결성 보정
      WORLDS.forEach(w => { s.progress[w] = Object.assign({ C: false, P: false, A: false }, s.progress[w] || {}); });
      return s;
    } catch (e) { return fresh(); }
  }

  let s = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };

  const gateDone = (w, g) => !!s.progress[w] && !!s.progress[w][g];
  const worldCleared = (w) => gateDone(w, 'A');
  const isWorldUnlocked = (w) => w === 1 || worldCleared(w - 1);
  function gateUnlocked(w, g) {
    if (!isWorldUnlocked(w)) return false;
    if (g === 'C') return true;
    if (g === 'P') return gateDone(w, 'C');
    if (g === 'A') return gateDone(w, 'P');
    return false;
  }
  // 지금 해야 할 첫 미완료 관문
  function nextGate() {
    for (const w of WORLDS) {
      if (!isWorldUnlocked(w)) continue;
      for (const g of GATES) if (!gateDone(w, g)) return { world: w, gate: g };
    }
    return null; // 전부 완료
  }

  return {
    GATES, WORLDS,
    get: () => s,

    touchStreak() {
      const t = today();
      if (s.lastPlay === t) return;
      s.streakDays = (s.lastPlay === yesterday()) ? s.streakDays + 1 : 1;
      s.lastPlay = t;
      save();
    },
    addXp(n) { s.xp += n; save(); },

    gateDone, worldCleared, isWorldUnlocked, gateUnlocked, nextGate,

    completeGate(w, g) { if (s.progress[w]) { s.progress[w][g] = true; save(); } },
    // 그 월드에서 다음에 할 관문(없으면 C부터 복습)
    nextGateInWorld(w) {
      for (const g of GATES) if (!gateDone(w, g)) return g;
      return 'C';
    },

    reset() { s = fresh(); save(); },
  };
})();
