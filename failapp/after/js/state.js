/* state.js — examath AFTER
 * localStorage 기반 진행 저장: XP · 스트릭 · 월드 해금
 * 무벌칙 원칙: 저장은 오직 성취(정답·완료)만. 실패는 저장하지 않는다.
 */
window.Store = (() => {
  const KEY = 'examath_after_v1';

  const dayStr = (d) => {
    const t = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return t.toISOString().slice(0, 10);
  };
  const today = () => dayStr(new Date());
  const yesterday = () => dayStr(new Date(Date.now() - 864e5));

  function fresh() {
    return { xp: 0, streakDays: 0, lastPlay: null, unlocked: 1, completed: {} };
  }
  function load() {
    try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); }
    catch (e) { return fresh(); }
  }

  let s = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };

  return {
    get: () => s,

    // 레슨 시작 시 1회 호출 → 하루 첫 플레이면 스트릭 갱신
    touchStreak() {
      const t = today();
      if (s.lastPlay === t) return;
      s.streakDays = (s.lastPlay === yesterday()) ? s.streakDays + 1 : 1;
      s.lastPlay = t;
      save();
    },

    addXp(n) { s.xp += n; save(); },

    completeWorld(w) {
      s.completed[w] = true;
      if (w >= s.unlocked && w < 3) s.unlocked = w + 1; // 다음 월드 해금
      save();
    },

    isUnlocked: (w) => w <= s.unlocked,
    isDone: (w) => !!s.completed[w],
    // 지금 추천할 월드 = 해금됐지만 아직 안 끝낸 첫 월드
    currentWorld() {
      for (let w = 1; w <= 3; w++) if (!s.completed[w]) return Math.min(w, s.unlocked);
      return 3;
    },

    reset() { s = fresh(); save(); },
  };
})();
