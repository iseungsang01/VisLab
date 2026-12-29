# VisLab · 관악캠퍼스 정문

![정문 광장 렌더링](cover.png)

Three.js와 WebGL 2로 만든 봄 광장 모형입니다. **index.html**을 브라우저에서 열면 설치 없이 오프라인으로 실행됩니다. 드래그로 회전하고 휠이나 두 손가락으로 확대합니다. 상단 네 시점과 햇빛 방향을 바꿔 보고 현재 장면을 PNG로 저장하세요.

![주변 조감도](map.jpg)

## 재사용

Node.js와 npm 환경에서 `npm ci` 후 `npm run build`를 실행하면 index.html을 재생성합니다. 배포에는 index.html 하나면 됩니다.

- campus.js의 campus(scene)는 기존 THREE.Scene에 모형을 추가합니다. 조명과 카메라는 호출자가 설정합니다.
- stops 배열은 이름, 카메라 x y z, 목표 x y z 순서입니다. y축이 위쪽이며 좌표는 모형 내부 단위입니다.
- main.js에서 WebGL 렌더러, 시점, 조명과 화면 저장을 설정합니다. page.html은 레이아웃입니다.

```js
import { campus, stops } from './campus.js'
campus(scene)
const [, x, y, z, tx, ty, tz] = stops[0]
camera.position.set(x, y, z)
camera.lookAt(tx, ty, tz)
```

## 범위와 참고 자료

[카카오맵](https://map.kakao.com/?q=서울대학교%20관악캠퍼스%20정문)에서 정문과 주변 시설의 상대 위치를 확인하고 [서울대 기록 자료](https://snu.ac.kr/about/history/history_record?bbsidx=134457&md=v)의 정문 사진을 참고했습니다. 지도 타일이나 사진을 장면에 사용하지 않았습니다. 건축물 형상, 산세, 도로, 조경과 치수는 직접 단순화한 가상 모형입니다. 길찾기나 실측용으로 쓸 수 없습니다. 서울대학교 공식 서비스가 아닙니다.

자체 코드 MIT · Three.js 라이선스는 THREE-LICENSE.txt에 포함했습니다.

조작 중에는 렌더링을 최대 28만 픽셀로 제한하고 마지막 카메라 입력 160ms 뒤에 정지 화면 해상도로 복귀합니다. 그림자는 빛이 바뀔 때 갱신합니다. 수목은 절차적으로 그린 교차 평면으로, 일부 각도에서는 납작하게 보일 수 있습니다.
