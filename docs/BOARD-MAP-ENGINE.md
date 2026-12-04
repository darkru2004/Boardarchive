# BOARD MAP ENGINE v0.1 — 독립 실험 단계

## 범위와 작업 격리
- 기본 브랜치 및 기존 게임, 호스트, 공용 UI, 저장, 멀티플레이, PWA precache 수정 금지.
- 이 브랜치는 지도 UI 프로토타입만 포함한다. 실물 게임의 지도/원작 자산은 포함하지 않는다.
- 지도 UI는 규칙 엔진이 아니다. 카메라 이동이나 선택은 합법 수, 난수, 전적, 멀티플레이 상태에 영향을 주지 않는다.
- 지도 데이터는 해당 플레이어에게 공개 가능한 view만 전달한다. 예상 경로/위험 분석은 게임별 선택 기능으로 후속 구현.

## 파일
- core/board-map-camera.js: 화면 독립 좌표 변환, 줌, 화면 경계, 다중 터치 후보.
- src/board-map.js: SVG 카메라, 입력/선택/필터, 3단계 정보 표시, 미니맵, 추적, 정리.
- map-lab/index.html: 가상 철도망, 독립 실행 화면. 모바일 하단 패널 / PC 측면 패널.
- tests/board-map-camera.test.mjs: 좌표 및 터치 판정 단위 테스트.

## 사용
```js
import {mountBoardMap} from '../src/board-map.js';
const map = mountBoardMap(container, {
  width: 1000, height: 750, maxZoom: 5,
  items: [
    {id:'route-1',kind:'route',points:[{x:100,y:100},{x:500,y:200}],color:'#b45245'},
    {id:'city-1',kind:'node',x:100,y:100,label:'도시',labelLevel:0},
    {id:'train-1',kind:'token',x:200,y:125,glyph:'T',label:'열차'},
    {id:'signal-1',kind:'detail',x:350,y:160,glyph:'!',minLevel:2}
  ],
  onSelect(id, item) { /* 게임별 상세 패널 표시. 여기서 곧바로 수 확정 금지. */ }
});
// 게임의 합법 행동을 확인한 뒤 선택 패널에서 별도 확정.
// 화면용 view 업데이트 시:
map.setData(nextVisibleItems);
map.setFilter(item => item.kind !== 'detail');
map.focus(500, 300, 2.7);
map.select('train-1', {zoom:true,notify:false});
map.follow('train-1');
map.stopFollowing();
map.reset();
map.destroy(); // 게임 mount().destroy()에서 반드시 실행
```

## 데이터/API 계약
- width,height: 월드 좌표 크기. 좌표는 좌상단 원점이며 화면 픽셀이 아님. 배경 URL은 게임이 ctx.art 등으로 확보해 전달.
- 각 item의 id는 유일하고 안정적이어야 한다. 점형은 x,y, 선형은 points 배열(2점 이상). kind는 route/node/token/detail 기본 스타일 구분용.
- color, dash, strokeWidth, radius, glyph, glyphColor, label, labelLevel, minLevel, priority, hidden, disabled는 선택 필드.
- level 0: zoom < 1.55; level 1: 1.55 이상, 2.6 미만; level 2: 2.6 이상.
- hidden/필터/minLevel은 표시와 탭 후보에 적용. disabled는 표시되지만 탭 후보에서 제외. 직접 select는 화면의 확대 단계와 별개로 호출 가능.
- 선택은 onSelect 콜백으로 전달되며 게임 행동을 확정하지 않는다. 터치 후보가 여러 개면 선택창을 제공한다.
- 22 CSS px 반경 터치 탐색; 우선순위, 거리로 정렬하되 후보가 여럿이면 모두 제시.
- getCamera(): {x,y,zoom,scale,viewportWidth,viewportHeight,level}. 카메라/선택은 로컬 UI 상태이며 네트워크로 보내지 않는다.
- drag/pinch/wheel/버튼/키보드 카메라 조작. 사용자의 직접 조작은 추적 및 진행 중 카메라 애니메이션을 중단한다.
- 부모에 명시적 높이 또는 flex/grid의 확정 높이를 제공해야 한다. 전체 지도를 1배로 계산하고 5배까지 확대.
- requestAnimationFrame으로 카메라 렌더를 묶는다. setData는 구조를 재생성하므로 매 프레임 호출 금지. 현재는 소~중규모 맵 대상.

## 시험
저장소 루트에서:
```sh
node tests/board-map-camera.test.mjs
python3 -m http.server 8000
```
브라우저에서 http://localhost:8000/map-lab/ 접속. main 배포 URL에서는 이 실험실이 아직 나타나지 않는다.

### 수동/브라우저 검수 체크리스트 (미실행)
- 390×844 / 360×800, 태블릿 가로, FHD/UHD: 가로 넘침/화면 잘림/패널 겹침 확인.
- 터치 드래그, 두 손가락 확대 중심, 손가락 하나를 떼면 선택 이벤트가 발생하지 않는지 확인.
- 복선 탭 시 후보 선택, 필터로 숨긴 대상의 터치 차단, 신호기가 정밀 줌에서 표시되는지 확인.
- 미니맵 클릭, 전체 보기, 열차 추적 및 직접 조작으로 추적 해제.
- 화면 회전/리사이즈, 페이지 이탈 및 재진입, CPU/GPU 프레임 시간 측정.
- 지도 글자 충돌 억제는 단순 사각형 근사이므로 한글 긴 지명/고밀도 맵에서 실측 필요.
- 실게임 어댑터 및 공용 UI 디자인 연동 전 브라우저 회귀 테스트 필요. 미니맵 키보드 접근성과 게임별 조작 패널은 후속 작업.
- 다수 오브젝트가 동시에 이동하는 경우 setData 재생성 대신 keyed update와 공간 인덱스 도입 검토.

## 병합 전 절차
1. 실제 모바일/데스크톱 브라우저 검수 및 수정.
2. 티켓투라이드와 플래시 포인트 어댑터를 별도 브랜치에서 시험.
3. 공개 정보/기존 게임 규칙/동기화 상태 불변 검증.
4. 최신 main 기준 충돌 확인, 공용 UI 연동 및 전체 회귀 테스트.
5. 사용자 승인 후에만 PWA 목록 갱신 및 병합.
