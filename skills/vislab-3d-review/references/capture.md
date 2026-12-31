# 고정 시점 기록

Python 3.10 이상에서 python -m pip install playwright pillow 및 python -m playwright install chromium을 실행한다. CHROMIUM_PATH 환경변수로 설치된 Chromium을 지정할 수 있다. 신뢰하는 로컬 HTML이나 localhost 서버에만 사용한다.

    python scripts/capture.py offline/campus.html checks/v1 --view gate=?hud=0 --view "bus=?hud=0&view=road"

기본 출력은 PNG다. 공개용으로 압축하려면 --jpeg를 추가한다. 셸에서 &가 있는 인수 전체를 따옴표로 감싼다. 다른 프로젝트는 앱이 제공하는 고정 카메라 쿼리를 쓴다. 쿼리가 없으면 기본 화면을 찍는다. 앱의 window.__worldTaste.ready가 있으면 기다린다. 다른 준비 신호는 --ready "window.sceneReady === true"처럼 전달한다. 캐릭터나 시계가 변하면 촬영 전에 프로젝트에서 시드와 시간을 고정한다.

수정 후 새 폴더에 같은 명령을 실행하며 --prior checks/v1 --refs photos를 추가한다. photos에는 뷰 이름과 같은 gate.jpg, bus.png 등을 둔다. report.html을 로컬에서 열고 개별 원본도 확인한다. 같은 구도가 아닐 경우 수치는 참고만 한다. 색상 통계는 전체 화면의 8비트 명도 평균과 표준편차를 255로 나눈 값이다. 로컬 보고서에 입력 사진 경로가 포함되므로 공개 자료에서는 제외한다.
