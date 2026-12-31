# VisLab · 사진 기반 3D 모델링 · 2.8

[경주 첨성대 3D 비교](https://iseungsang01.github.io/VisLab/examples.html) · [검증 기록](TRIALS.md) · [검수 전후 비교](https://iseungsang01.github.io/VisLab/skill.html) · [스킬 ZIP](https://github.com/iseungsang01/VisLab/releases/download/v2.8.0/vislab-3d-review.zip) · [서울대 정문에서 걷기](https://iseungsang01.github.io/VisLab/campus.html) · [버스 앞에서 보기](https://iseungsang01.github.io/VisLab/campus.html?view=road)

[vislab-3d-review](skills/vislab-3d-review/SKILL.md)는 사진과 설명으로 브라우저에서 돌려 보거나 걸어 볼 수 있는 3D 장면을 제작하는 Codex 스킬입니다. 새 프로젝트에서는 Codex가 Three.js 코드를 작성해 첫 모델을 만들고, 실제 렌더를 사진과 대조해 형태·조명·재질을 수정합니다. 기존 프로젝트의 수정에도 같은 스킬을 씁니다.

## 사진으로 새 모델 만들기

1. 스킬 ZIP을 풀어 vislab-3d-review 폴더를 ~/.codex/skills/에 넣습니다.
2. 새 Codex 세션에서 빈 작업 폴더를 열고 사용 권한이 있는 사진을 첨부합니다. 알려진 치수와 측면 사진이 있으면 함께 제공합니다.
3. 아래처럼 요청합니다. 스킬은 Codex가 따르는 지침과 촬영 도구로 구성됩니다. 프로젝트에 따라 의존성 설치와 로컬 실행이 필요합니다.

> $vislab-3d-review 첨부한 사진을 참고해 빈 폴더에서 3D 모델을 만들어 줘. 브라우저에서 돌려 볼 수 있게 하고, 사진과 비교해 개선한 뒤 첫 모델과 최종 모델을 같은 각도에서 보여 줘.

장면 코드와 실행 방법, 같은 위치의 비교 화면을 확인합니다. 치수가 없으면 상대 비율을 쓰고 사진에 없는 뒷면은 추정합니다. 첨성대와 서울대 정문은 제작 사례입니다. 공개 웹페이지에서는 미리 제작한 예제를 살펴볼 수 있습니다.

[촬영 도구](skills/vislab-3d-review/references/capture.md)는 Python Playwright와 Pillow로 로컬 웹 장면의 시점별 렌더, 명도 통계, 비교 HTML을 기록합니다. 원인 판단과 코드 수정은 스킬을 읽은 Codex가 수행합니다. 스킬 자체는 사진을 외부 서비스에 업로드하지 않습니다. Codex에서 사진을 열 때는 전송 권한과 개인정보를 확인하세요.

## 사례 — 정문 보행자와 차량

![정문 첫 화면](tour-screen.jpg)

샤 글자가 읽히는 광장에서 시작해 W로 정문을 지나갑니다. WASD로 이동하고 Shift로 빠르게 걷습니다. 드래그로 시선을 돌리며 모바일은 왼쪽 조이스틱을 사용합니다. 이동 범위는 광장부터 수경 시설과 갈림길 너머까지입니다. [첨성대 나무 전후](https://iseungsang01.github.io/VisLab/skill.html#trees)에서 나무 표현을 비교할 수 있습니다. 미리 렌더링한 나무가 카메라를 향하므로 근거리에서 가지의 입체감은 제한됩니다. 실제 지도 좌표와 치수는 추정치입니다.

전후 이미지는 v2.3.0과 v2.4.0의 모델을 동일한 검수용 카메라로 촬영했습니다. 근접 촬영은 campus.html?hud=0&inspect=person 에서 person을 bus, doors, car, side로 바꿔 재현합니다. [5511번](https://blog.naver.com/seoul_720/223787821690)과 [아반떼 전면](https://blog.naver.com/ahnee_/223100119119) 및 [측면](https://otl-daegu.tistory.com/37) 사진은 구조를 참고하는 데 사용했습니다. 실제 사진과 지도 타일은 배포하지 않습니다.

## VisLab Studio

브라우저에서 부품을 만들고 배치하는 Three.js 기반 편집기입니다. 전체 소스 ZIP에서 offline/index.html을 열면 오프라인으로 작동합니다. [vislab-modeling](skills/vislab-modeling/SKILL.md)은 이 편집기의 JSON 프로젝트 제작을 지원합니다.

### 실제 AI 반복 검토

[실행 기록](route-evaluation.json)의 번호는 0부터 시작합니다. 기준 모델과 수정안 두 개에 같은 장면 설정을 적용하여 네 지점을 매번 다시 렌더링했습니다. Codex의 첫 제안은 차량과 나무의 배치를 바꿨습니다. 두 번째 제안은 후반 두 지점의 버스 가림을 줄였지만 앞쪽 시야를 악화시켜 기각됐습니다. 이 기록은 초기 장면 조정 결과이며 이후 모델은 별도 수정했습니다. 이 판정은 시각적 의견입니다.

재현하려면 1280×800 JPEG 사진 네 장을 이동 순서대로 0.jpg부터 3.jpg까지 준비하세요. Python Playwright, Chromium, 로그인된 Codex CLI가 필요합니다. 아래 명령은 사진과 렌더, 설정 값을 Codex 서비스로 전송합니다. 전송 권한이 있는 사진만 사용하세요. rounds 2이면 최초 검토 포함 최대 세 번 호출됩니다.

    python gate_review.py ./my-targets --out ./runs/check-01 --rounds 2 --codex

출력 폴더의 best.json은 채택한 설정입니다. 검토 후 scene-defaults.json에 반영하고 npm run build로 다시 빌드합니다. 이 스크립트는 정문 모형의 한정된 배치·조명·재질 값만 조정합니다. 새로운 도로나 건물을 생성하지 않습니다. python route_test.py는 첫 시점, 자유 이동, 멈춤, 충돌과 터치 조작을 검사합니다.

## 사진을 보고 고치는 방법

[편집기 실행](https://iseungsang01.github.io/VisLab/) · [정문 지상 시점](https://iseungsang01.github.io/VisLab/campus.html?cam=hero) · [오프라인 패키지](https://github.com/iseungsang01/VisLab/releases/tag/v2.2.0)

![정문 지상 시점](street.jpg)

1. 편집기에서 목표 사진을 열고 분할 또는 겹치기로 구도를 맞춥니다. 형태에서는 무채색 기본 조명을, 조명에서는 현재 조명과 무채색을, 재질에서는 최종 표면을 봅니다.
2. 검토 ZIP을 저장합니다. 목표 사진 사본, 렌더 세 장, 부품 정보와 검토 지시가 들어갑니다. 외부에 전달하기 전에 사진과 부품 이름을 확인하세요.
3. Codex에 ZIP을 주고 review.md에 따라 review.json을 요청합니다. 같은 탭에서 AI 의견 열기로 읽어 위치, 바꿀 값, 이유를 확인합니다. 수정 적용은 한 번에 한 항목만 처리합니다. 확인 전 장면이나 카메라를 바꿨으면 다시 검토하세요.
4. 같은 시점에서 다시 ZIP을 저장하면 직전 렌더가 포함됩니다. 개선되지 않으면 취소합니다. AI의 판단은 시각적 의견이며 실측 품질 인증이 아닙니다.

정문 예제는 사진 비교와 6점 카메라 맞춤을 지원합니다. 지상 시점처럼 기둥이 가까이 보이는 측면 사진에서 안내 순서대로 점을 찍으세요. 오차는 프레임 높이 대비 여섯 점의 투영 거리 RMS입니다. 정문은 별도 코드 예제이므로 편집기의 JSON 부품 수정은 편집기 모델에만 적용됩니다.

### 로컬 반복 실행

Python Playwright와 Chromium이 필요합니다. 프로젝트 루트에서 다음 명령으로 외부 전송 없이 첫 검토 자료를 생성합니다. 새 출력 폴더를 사용하세요.

    python review_loop.py reference.jpg --project skills/vislab-modeling/assets/clock.json --out runs/clock

Codex CLI를 설치하고 인증한 환경에서만 다음 옵션을 사용합니다. 목표 사진, 렌더와 부품 요약이 구성된 Codex 서비스로 전송되며 사용량이 발생할 수 있습니다. 입력 파일은 유지하고 매회 별도 프로젝트를 저장합니다.

    python review_loop.py reference.jpg --project skills/vislab-modeling/assets/clock.json --out runs/review --codex --rounds 3

각 회차에 한 변경만 적용합니다. 검토 통과, 직접 수정 필요, 같은 제안 반복, 설정 횟수 도달 시 멈춥니다. 최종 선택은 각 폴더의 3-material.jpg와 project.json을 함께 비교하세요.

### 성능과 한계

웹 빌드는 모델 포맷 변환, 입체 연산, ZIP 모듈과 표면 텍스처를 필요할 때 요청합니다. 정적 장면은 그리기 요청을 중단합니다. 60fps를 목표로 하며 조작이 느릴 때만 렌더 배율을 90%, 80%로 낮춘 뒤 입력이 끝나면 복원합니다. 기기 픽셀 비율 상한은 2입니다. 대형 메시의 연산과 파일 인코딩에는 대기 시간이 생길 수 있습니다.

python perf.py는 로컬 웹 빌드의 연속 회전 중 화면 렌더 빈도와 최소 너비를 측정합니다. python review_test.py는 고정된 검토 응답으로 반복 실행 경로를 확인하며 실서비스를 호출하지 않습니다. 웹소스는 HTTP로 열거나 offline/index.html을 실행하세요.

[공개 재질 출처와 라이선스](MATERIALS.md)

## 첫 모델 만들기

1. 새 장면에서 빈 장면을 고릅니다. 원기둥을 추가하고 분할 수와 위쪽 반지름을 조절합니다.
2. 단면 그리기에서 점을 찍고 돌출 또는 회전체를 선택합니다. 회전체의 왼쪽 경계는 회전축입니다.
3. 장면 목록에서 부품을 고릅니다. W, E, R로 이동, 회전, 배율을 바꿉니다. F는 선택 부품을 화면에 맞춥니다. 스냅은 위치 0.25, 각도 15°, 배율 0.1 단위입니다.
4. 두 입체가 겹치도록 배치하고 상대 도형을 고르면 합치기, 빼기, 교차를 쓸 수 있습니다. 빼기는 선택한 부품에서 상대 도형을 뺍니다. 연산 후에는 단일 메시가 됩니다. 이전 부품은 실행 취소로 복원하세요.
5. 프로젝트 저장으로 JSON을 보관합니다. 자동 저장되지 않습니다. 외부 전달용으로 GLB, STL, OBJ 또는 PNG를 내보냅니다.

## Codex로 모델 만들기

[vislab-modeling 스킬](skills/vislab-modeling/SKILL.md)을 Codex에 지정하고 원하는 부품과 치수를 설명합니다. 만든 JSON을 불러와 직접 편집합니다. 브라우저 편집기는 AI 서버에 연결하지 않습니다.

> vislab-modeling 스킬과 탁상시계 예제를 사용해 문자판에 분 눈금을 추가하고 시침과 분침이 4시 30분을 가리키도록 편집 가능한 JSON으로 저장해 줘.

[탁상시계 예제 JSON](skills/vislab-modeling/assets/clock.json)에는 본체, 테두리, 12개 눈금, 바늘 등 21개의 개별 부품이 있습니다.

![시계 프로젝트](clock.jpg)

## 형식과 범위

- GLB는 내장 리소스가 있는 비압축 정적 모델을 권장합니다. 불러온 그룹은 한 단위로 편집합니다. 외부 텍스처, 애니메이션과 리깅의 왕복 보존은 지원하지 않습니다.
- OBJ는 별도 MTL 없이, STL은 형상만 처리합니다. 단위는 상대 좌표입니다. 개방된 메시나 겹치는 면에서는 입체 연산이 실패할 수 있습니다.
- 프로젝트는 편집할 부품과 조명 값을 기록합니다. 시점, 선택 상태, 실행 취소 목록은 다시 열 때 초기화됩니다. 실행 취소는 최근 50개 작업을 보관합니다.
- 장면은 브라우저에서 처리됩니다. 대형 모델을 불러오거나 여러 번 복제하면 메모리 사용량이 커집니다.

## 개발과 테스트

Node.js에서 npm ci와 npm run build를 순서대로 실행합니다. studio.js와 studio.html은 편집기에, main.js와 page.html 및 campus.js는 캠퍼스 예제에 사용됩니다. 저장소의 두 HTML 결과물은 빌드 시 갱신됩니다.

Python Playwright와 Chromium을 설치한 뒤 저장소 루트에서 python smoke.py를 실행합니다. CHROMIUM_PATH 환경변수로 브라우저 실행 파일을 지정할 수 있습니다. 테스트는 내보내기, 재가져오기, 입체 연산, 프로젝트 복원, 시계 부품과 모바일 너비를 확인하며 미리보기를 갱신합니다.

## 캠퍼스 예제

[campus.html](campus.html)은 정문, 미술관, 주차장과 운동장 주변을 직접 모델링한 별도 시각화입니다. [카카오맵](https://map.kakao.com/?q=서울대학교%20관악캠퍼스%20정문)과 [서울대 기록 자료](https://snu.ac.kr/about/history/history_record?bbsidx=134457&md=v)를 참고한 개념도입니다. 실측 및 길찾기에 사용할 수 없습니다.

![정문 예제](cover.png)

자체 코드와 Three.js, three-bvh-csg, three-mesh-bvh와 fflate는 MIT 라이선스로 배포합니다. 생성한 HTML에 각 라이선스 문구가 포함됩니다.
