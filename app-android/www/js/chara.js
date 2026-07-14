/* 수리 마을 — 메인 캐릭터 "아미고" (통통한 햄스터, CSS로 그림)
   월드마다 변신: 꼬마 모험가 → 숲 요정 → 아기 용
   뺄셈 = 배고픈 아미고 볼주머니에 블록 채워 주기. 받아내림 = "십 막대는 너무 커! 쪼개 줘!" */
window.SM = window.SM || {};
SM.chara = (function () {

  /* 월드별 변신 폼 */
  const FORMS = {
    1: { title: '꼬마 모험가', cls: 'f-basic', c1: '#fffaf0', c2: '#e9d8b8',
         intro: '안녕! 난 햄스터 아미고야 🐹 볼주머니에 블록 채워 줘!' },
    2: { title: '숲 요정', cls: 'f-forest', c1: '#cdea9e', c2: '#8fce5a',
         intro: '숲 요정 아미고로 변신! 십 막대는 커서 못 먹어… 쪼개 줘!' },
    3: { title: '아기 용', cls: 'f-dragon', c1: '#a5dbf7', c2: '#4f9fd8',
         intro: '아기 용 아미고! 십 막대도 통째로 꿀꺽~' },
    4: { title: '칼잡이 셰프', cls: 'f-chef', c1: '#fffaf0', c2: '#e9d8b8',
         intro: '난 칼잡이 셰프 아미고! 정답 재료는 내 칼을 못 피하지 🔪' },
  };

  function create(mount, opts) {
    const root = document.createElement('div');
    root.style.setProperty('--cs', (opts.size || 130) + 'px');
    root.innerHTML =
      '<div class="bubble hidden"></div>' +
      '<div class="ear ear-l"><div class="ear-in"></div></div>' +
      '<div class="ear ear-r"><div class="ear-in"></div></div>' +
      '<div class="hat"></div>' +
      '<div class="cleaver"><div class="cl-blade"></div><div class="cl-handle"></div></div>' +
      '<div class="horn horn-l"></div><div class="horn horn-r"></div>' +
      '<div class="wing wing-l"></div><div class="wing wing-r"></div>' +
      '<div class="tail"></div>' +
      '<div class="body">' +
        '<div class="pouch pouch-l"></div><div class="pouch pouch-r"></div>' +
        '<div class="muzzle"></div>' +
        '<div class="brow brow-l"></div><div class="brow brow-r"></div>' +
        '<div class="eye eye-l"><div class="pupil"></div></div>' +
        '<div class="eye eye-r"><div class="pupil"></div></div>' +
        '<div class="cheek cheek-l"></div><div class="cheek cheek-r"></div>' +
        '<div class="wh wh-l1"></div><div class="wh wh-l2"></div>' +
        '<div class="wh wh-r1"></div><div class="wh wh-r2"></div>' +
        '<div class="nose"></div>' +
        '<div class="mouth"></div><div class="tongue"></div>' +
        '<div class="teeth"></div>' +
        '<div class="scarf"></div>' +
      '</div>';
    mount.appendChild(root);

    const bubble = root.querySelector('.bubble');
    let bubbleTimer = null, moodTimer = null;
    let form = FORMS[1];

    function applyForm(w) {
      form = FORMS[w] || FORMS[1];
      root.className = 'chara ' + form.cls + ' m-idle';
      root.style.setProperty('--c1', form.c1);
      root.style.setProperty('--c2', form.c2);
    }
    applyForm(opts.world || 1);

    function setMood(m, dur, backTo) {
      clearTimeout(moodTimer);
      root.className = root.className.replace(/\bm-[a-z]+\b/g, '').replace(/\s+/g, ' ').trim() + ' m-' + m;
      if (dur) moodTimer = setTimeout(function () { setMood(backTo || 'idle'); }, dur);
    }
    function say(text, dur) {
      clearTimeout(bubbleTimer);
      bubble.textContent = text;
      bubble.classList.remove('hidden');
      bubbleTimer = setTimeout(function () { bubble.classList.add('hidden'); }, dur || 3000);
    }
    function replay(cls) {
      root.classList.remove(cls);
      void root.offsetWidth;
      root.classList.add(cls);
    }

    return {
      el: root,
      get formTitle() { return form.title; },
      get intro() { return form.intro; },
      setMood: setMood,
      say: say,
      /* 냠! 씹고 나서 다시 배고픈 얼굴로 */
      chomp: function (backTo) { setMood('chew', 460, backTo || 'hungry'); replay('pop'); },
      cheer: function (dur) { setMood('happy', dur || 2200); replay('jump'); },
      sad: function (dur) { setMood('sad', dur || 1300); },
      hungry: function () { setMood('hungry'); },
      idle: function () { setMood('idle'); },
      /* 변신! */
      transformTo: function (w) { applyForm(w); replay('transform-fx'); },
    };
  }

  return { create: create, FORMS: FORMS };
})();
