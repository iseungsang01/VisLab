# VisLab Studio 2.3

브라우저에서 부품을 만들고 배치하는 Three.js 기반 3D 편집기입니다. WebGL 2를 지원하는 브라우저에서 [offline/index.html](offline/index.html)을 내려받아 열면 오프라인으로 작동합니다.

![작업등 편집 화면](studio.jpg)

## 정문 앞길 따라 걷기

[1인칭 자유 이동](https://iseungsang01.github.io/VisLab/campus.html?cam=walk) · [버스 앞 시점](https://iseungsang01.github.io/VisLab/campus.html?cam=walk&station=4&view=road) · [자동 이동 시작](https://iseungsang01.github.io/VisLab/campus.html?cam=walk&play=1) · [조감도에서 시작](https://iseungsang01.github.io/VisLab/campus.html?cam=away)

![정문 앞길](tour-screen.jpg)

WASD로 시선 기준 전후좌우 이동, Shift로 빠르게 이동, 마우스 드래그로 시선을 조절합니다. 자동 이동 도중에도 WASD를 누르면 자유 이동으로 전환합니다. 경로 복귀를 누르면 현재 위치에서 길을 따라 가장 가까운 지점으로 돌아옵니다. 이동 범위는 정문 광장과 도로 주변으로 제한하며 주요 차량과 구조물에 간단한 충돌 판정을 적용합니다.

조감도의 파란 번호를 누르면 한 3D 장면 안에서 눈높이 시점으로 바뀝니다. 자동 이동 중에도 드래그로 주위를 둘러볼 수 있습니다. 정문 보기로 시선을 돌리고 휠, 위치 슬라이더, 이전·다음 버튼으로 구간을 이동하세요. 링크에 cam=walk&station=3을 지정하면 세 번째 위치에서 출발합니다.

이 구간은 서울대 정문 옆의 네 관찰 지점을 수동으로 정렬한 직선 모형입니다. 좌표와 이동 속도는 모형 내부 단위이며 실제 지리 좌표가 아닙니다. 카카오맵 로드뷰 사진을 공개본에 포함하지 않습니다.

### 실제 AI 반복 검토

[실행 기록](route-evaluation.json)의 번호는 0부터 시작합니다. 기준 모델과 수정안 두 개에 같은 장면 설정을 적용하여 네 지점을 매번 다시 렌더링했습니다. Codex의 첫 제안은 차량과 나무의 배치를 바꿨습니다. 두 번째 제안은 후반 두 지점의 버스 가림을 줄였지만 앞쪽 시야를 악화시켜 기각됐습니다. 공개본은 1번 수정안을 사용합니다. 이 판정은 시각적 의견입니다.

재현하려면 1280×800 JPEG 사진 네 장을 이동 순서대로 0.jpg부터 3.jpg까지 준비하세요. Python Playwright, Chromium, 로그인된 Codex CLI가 필요합니다. 아래 명령은 사진과 렌더, 설정 값을 Codex 서비스로 전송합니다. 전송 권한이 있는 사진만 사용하세요. rounds 2이면 최초 검토 포함 최대 세 번 호출됩니다.

    python gate_review.py ./my-targets --out ./runs/check-01 --rounds 2 --codex

출력 폴더의 best.json은 채택한 설정입니다. 검토 후 scene-defaults.json에 반영하고 npm run build로 다시 빌드합니다. 이 스크립트는 정문 모형의 한정된 배치·조명·재질 값만 조정합니다. 새로운 도로나 건물을 생성하지 않습니다. python route_test.py는 조감도 지점 선택, 걷기, 자동 재생과 멈춤을 검사합니다.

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
