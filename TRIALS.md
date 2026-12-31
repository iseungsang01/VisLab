# 서울대 정문과 경주 첨성대

[사진과 3D 모델 비교](https://iseungsang01.github.io/VisLab/examples.html) · [검수 스킬](skills/vislab-3d-review/SKILL.md) · [Three.js 모델](trials.js)

## 2.7 추가 검수

기존 네 곳에서 캠퍼스 안쪽으로 여섯 곳을 더 살폈다. [열 지점 비교](https://iseungsang01.github.io/VisLab/skill.html#fork)는 두 버전에 같은 검수용 카메라를 적용한 렌더다. 로드뷰와 대조해 수경 시설, 보행로, 갈림길을 근사했다. walk_test.py는 기존 셔틀과 승용차가 있던 곳을 지나 갈림길 너머까지 키보드로 이동한다. [첨성대](https://iseungsang01.github.io/VisLab/skill.html#trees)는 같은 시점에서 나뭇가지의 빈 공간과 반복 패턴을 비교했다.

## 이전 버전에서 시험한 내용

서울대 정문은 로드뷰 네 지점과 정면 사진을 대조했다. 첨성대는 아래 공개 사진을 참고했다. Codex가 각 대상을 단순한 기하 도형으로 만들고, v2.4.0 배포 ZIP에서 푼 스킬의 capture.py로 촬영했다. 사진과 초기 렌더를 대조해 모델 코드를 수정하고 같은 카메라와 옆면에서 다시 확인했다. 이 사례에서는 Codex가 직접 시각 검수와 코드 수정을 했다. 촬영 도구는 웹 장면을 기록하고 비교 자료를 생성한다. 너비 측정 코드는 이 시연 프로젝트에 추가했다.

- **건축물** · 첨성대의 아래쪽이 불룩한 윤곽, 단마다 엇갈린 돌, 윗부분의 보와 창을 비교했다. 첫 수정에서 돌을 나눠 쌓았지만 창 안쪽의 밝기가 바깥과 비슷해 개구부가 눈에 띄지 않았다. 안쪽 면을 어둡게 하고 창틀을 추가했다. 두 번째 검수에서 드러난 검은 테두리를 별도 재질로 고치고 옆면에서도 깊이를 확인했다. 돌의 배치와 실제 내부 구조는 추정이다.
- **서울대 정문** · 네 지점의 수정 전후를 같은 순서로 촬영했다. 정문 광장의 배수구, 옹벽, 도로 유도선, 조명 기구를 맞췄다. 모형의 버스 중심을 Z=14.4로 바꾸자 마지막 횡단보도 사진에 없는 버스 앞면이 화면을 가려 기각했다. Z=9.6에서 재촬영했다. 흰 버스가 있던 자리에 5511번을 시연용으로 배치했다. 카카오맵 로드뷰 원본은 배포하지 않는다.
- **주변 환경** · 첨성대를 중심으로 마당과 식생, 나무 울타리, 멀리 보이는 능선을 구성했다. 지면에 드리운 그림자는 고정된 방향광으로 계산한다. 실제 태양 위치, 식재 위치와 뒤쪽 지형은 추정이다.

## 같은 시점에서 측정한 너비

각 물체의 보이는 전체 높이를 1로 놓았다. 바닥에서 40%, 60%, 80% 올라간 줄에서 왼쪽 끝부터 오른쪽 끝까지의 폭을 전체 높이로 나눴다. 렌더는 배경과 그림자를 뺀 밝은 마스크에서 측정했다. 아래 오차는 세 비율을 소수 셋째 자리로 반올림한 후 사진과의 절대 차이를 평균해 100을 곱한 값이다.

| 대상 | 단계 | 40% | 60% | 80% | 평균 차이 |
|---|---|---:|---:|---:|---:|
| 첨성대 | 사진 추정 | .434 | .325 | .311 | — |
| 첨성대 | 첫 모델 | .423 | .372 | .320 | 2.23%p |
| 첨성대 | 첫 수정 | .418 | .317 | .289 | 1.53%p |
| 첨성대 | 최종 | .432 | .328 | .306 | 0.33%p |

첨성대 사진은 높이 540px 미리보기에서 외곽을 눈으로 추정했다. 카메라 보정과 모델 수정에 참고한 세 지점이므로 **독립적인 평가 점수나 전체 사진 일치율로 해석할 수 없다.** 첨성대의 작은 차이는 수동 판독 오차 범위에 들어갈 수 있다. 다른 작업자에게 맡겼을 때의 성공률과 작업 시간 절감은 측정하지 않았다.

## 재현

전체 소스 ZIP을 풀고 프로젝트 루트에서 실행한다. 빌드 파일은 동봉되어 있다. 모델 코드를 바꾼 경우 npm ci와 npm run build를 먼저 실행한다. Python 3.10 이상, Playwright, Chromium, Pillow가 필요하다.

    python -m pip install playwright pillow
    python -m playwright install chromium
    python trial_test.py
    python skills/vislab-3d-review/scripts/capture.py offline/examples.html checks/first --view "tower=?case=tower&capture&stage=0" --view "reverse=?case=tower&capture&side&stage=0" --refs trials
    python skills/vislab-3d-review/scripts/capture.py offline/examples.html checks/last --view "tower=?case=tower&capture&stage=2" --view "reverse=?case=tower&capture&side&stage=2" --prior checks/first --refs trials

checks/last/report.html을 연다. 새 실행에는 다른 출력 폴더를 쓴다. stage=1은 첫 수정이다. 옆면에는 실물 대조 사진이 없어 3D 연결 상태만 확인했다. 측정은 1440×900, 기기 픽셀 비율 1에서 실행했다. 카메라와 시드, 조명은 trials.js에 기록했다. 시험 장치의 GPU는 Radeon 780M이다.

## 사진 출처

- [Cheomseongdae 첨성대](https://commons.wikimedia.org/wiki/File:Cheomseongdae_첨성대.jpg) · Mosbatho / Wikimedia Commons · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · 위키미디어의 960px 축소본. 사진 라이선스가 코드 라이선스와 별도로 적용된다.
