# 수리 마을 (examath) — 뺄셈 학습 게임 MVP

메인 캐릭터 **아미고**(귀여운 고양이)와 함께, 십 막대를 **"쨍그랑!" 쪼개며** 받아내림을 몸으로 익히는 초등 뺄셈 게임.
한국 초등 수학과 교육과정 위계 + CPA(Concrete→Pictorial→Abstract) 지도법 기반.
(커리큘럼 설계 근거: `docs/curriculum.md` / `CLAUDE.md`)

## 게임 특징 (트렌드 반영)
- 🐱 **아미고**: 월드마다 변신하는 메인 캐릭터 (꼬마 모험가 → 숲 요정 → 아기 용). 말풍선 안내·표정·응원
- 🍽 **먹이 주기** = 뺄셈: 배고픈 아미고에게 블록을 먹임. 받아내림 = "십 막대는 너무 커! 쪼개 줘!"
- 🪜 **계단길**(수직선 모델): 계단을 오르내려 정답 칸에서 ✓. 틀리면 데굴데굴 추락! 두 자리 빼기는 ⏬십 점프(−10)
- 🔥 **콤보** & ⬆️ **XP·레벨**: 연속 정답 콤보 보너스, 문제마다 경험치, 레벨업 연출
- 📳 진동·효과음·화면 흔들림 등 쥬시한 피드백 (전부 코드 합성, 외부 에셋 0)

## 실행 방법

설치가 필요 없습니다. 아래 중 하나로 실행하세요.

1. **가장 간단:** `index.html`을 더블클릭 → 브라우저에서 바로 실행
2. 로컬 서버(선택): 폴더에서 `python -m http.server 8000` 후 `http://localhost:8000` 접속
3. 태블릿/폰: 같은 Wi-Fi에서 PC의 로컬 서버 주소로 접속 (터치 조작 지원)

진행 기록은 브라우저 localStorage에 자동 저장됩니다.

## MVP 범위 (트랙 A · WORLD 1~3)

| 월드 | 내용 | 교육과정 |
|------|------|----------|
| 🌾 초원 마을 | 두 자리 ± 한 자리 (받아올림/내림 없음) | 1학년 |
| 🌲 쪼개기 숲 | 두 자리 − 한 자리 **(받아내림)** ★핵심 | 2학년 |
| ⛰️ 바위산 | 두 자리 − 두 자리 (받아내림) | 2학년 |

각 월드는 CPA 3관문으로 구성:

- 🧱 **실습장 (Concrete)** — 배고픈 아미고에게 블록 먹이기. 낱개가 모자라면 십 막대를 탭 → 쨍그랑! 낱개 10개로 쪼개짐
- 🪜 **계단길 (수직선 모델)** — 계단을 오르내려 정답 칸에서 ✓. 틀리면 추락 후 재도전
- 🗼 **시험탑 (Abstract)** — 세로셈만으로 풀기. 막히면 "블록 도움 보기" 버튼 (5문제 중 4문제 한 번에 맞히면 통과 → 다음 마을 해금 + 아미고 변신!)

## 학습 설계 반영 사항

- **CPA 연결**: 블록 개수와 숫자를 항상 병기 ("십 4개 = 40")
- **무벌칙**: 틀려도 감점 없이 재시도, 부드러운 피드백
- **받아내림 강제 출제**: WORLD 2·3은 항상 (윗수 일의 자리 < 아랫수 일의 자리)
- **받아내림 표기 학습**: 시험탑에서 틀리면 세로셈 위에 받아내림 메모 자동 표시
- **부모님 방**: 곱셈 잠금 뒤에 월드/관문별 별·통과 현황, 최근 기록, 교육과정 매핑

## 파일 구조

```
index.html      화면 뼈대
style.css       스타일 (아미고 캐릭터/블록/계단/애니메이션)
js/audio.js     효과음·진동 (WebAudio 합성 — 외부 파일 없음)
js/state.js     진행 저장(localStorage) + 해금 규칙 + XP/레벨
js/problems.js  월드 정의 + 문제 생성기 (받아내림 강제)
js/chara.js     아미고 캐릭터 (표정/말풍선/변신)
js/blocks.js    블록 보드 — "십 쪼개기" + 먹이 주기 모드
js/stairs.js    계단길 미니게임 (수직선 모델, 십 점프, 추락)
js/stages.js    CPA 3단계 진행 + 콤보/XP
js/main.js      화면 전환·지도·결과·변신 연출·부모님 방
docs/curriculum.md  커리큘럼 설계 근거 문서
app-android/    안드로이드 앱 포장 (Capacitor) — 아이콘·스플래시·서명 설정 포함
```

## 안드로이드 빌드 (app-android/)

```powershell
# 웹 파일 갱신 후:
cd app-android
Copy-Item ..\index.html, ..\style.css www\ -Force; Copy-Item ..\js\*.js www\js\ -Force
npx cap copy android
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
cd android
.\gradlew.bat assembleDebug        # 테스트용 APK
.\gradlew.bat bundleRelease        # 구글 플레이 제출용 AAB (서명 자동)
```

- 스토어 제출 파일: `app-android/android/app/build/outputs/bundle/release/app-release.aab`
- ⚠️ **서명 키 백업 필수**: `app-android/keystore/surimaeul-release.jks` + `app-android/android/key.properties`
  (분실 시 앱 업데이트 불가 — USB·클라우드 등 두 곳 이상에 복사해 두세요. 이 두 파일은 절대 공개 저장소에 올리지 말 것)
- targetSdk 35 (2026년 구글 플레이 신규 앱 요건 충족)

## 다음 확장 (설계서 로드맵)

- WORLD 4~7 (덧셈 받아올림, 세 자리·네 자리 뺄셈)
- 트랙 B (곱셈: 묶어세기 → 구구단), 트랙 C (나눗셈)
- Interleaving(이전 유형 섞기), 어림셈 미니 질문 (WORLD 5+)
- 취약 유형 자동 재출제, 앱스토어 포장(Capacitor 등)
