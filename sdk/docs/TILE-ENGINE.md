# TILE ENGINE — Mahjong Tile Kit v1
2026-12-05 · 신규 선택형 공용 SDK 추가 공표 (PR 검수 후 사용)
- 진입점: [sdk/src/tile-kit.js](../src/tile-kit.js) `createTileKit(root, options)`; 순수 계약: [sdk/core/tile-model.js](../core/tile-model.js).
- 참새작, 마작, 루미큐브, 도미노 등 두께가 있는 패 표현 전용. 기존 카드/토큰/격자 엔진 대체 및 기존 게임 일괄 이식 금지.
- 원작 규칙/AI/패산 무작위/정렬 순서/합법 수/점수 및 좌석별 비공개 상태는 게임 소유. 게임이 공개 뷰를 구성할 때 숨긴 패 ID도 좌석별 불투명 식별자로 발급한다. 패 정의나 숨은 값이 식별자에 들어가면 안 된다.
- CSS 합성, 3D WebGL 없음. 아이보리/녹색 기본 외관, flat/standing/stacked 깊이 표현, 90도 단위 회전, 선택 돌출, 키보드 버튼, 동일 ID 노드 재사용 및 FLIP 이동. 실제 패산/트레이/버림패 위치는 게임이 배치. 이미지 없거나 로딩 실패 시 문자 및 재질 fallback.
- 게임별 패 앞면/후면 PNG는 개인 자산 JSON의 그룹/슬롯으로 관리. resolveArt로 연결. 이미지는 패 전면만, 두께는 코드 합성. 실제 참새작 문양과 완성 아트는 별도.
- root 내부 전용 빈 zone element를 anchor로 사용. 서로 다른 zone에 같은 anchor 금지. 기본 --ba-tile-width:44px; 게임에서 크기/가로 배열/여백 결정. 겹침, 좁은 화면, 최대 인원, 방향 및 실기 검수는 게임별 필수.
- 최초/복원 setView는 정적; 동일 revision은 효과 재생 없음. 확정 event만 onImpact에 전달하여 기존 FX/SFX로 연결(중복 호출 금지). motion OFF/시스템 reduced motion/hidden 시 이동 효과 억제. onImpact는 사운드 설정과 별도로 게임이 관리. destroy 필수.
- 패의 회전/뒤집기/패산 연출은 표현 기능이며 실제 게임 규칙을 구현하지 않는다. 애니메이션은 단순 이동/선택/섞기 피드백이고 물리 충돌 시뮬레이션은 하지 않는다.

## 사용 예시
```js
import {createTileKit} from '../src/tile-kit.js';
const kit=createTileKit(root,{
 definitions:[{id:'bamboo-1',label:'1삭',glyph:'一',art:'bamboo-1'}],
 resolveArt:key=>gameArtLookup(key),
 onIntent:({tileId,revision})=>requestLegalMove(tileId,revision),
 onImpact:event=>playConfirmedTileSound(event),
});
kit.setView({revision:0,zones:[
 {id:'hand',tiles:[{id:'public-local-1',face:'front',definitionId:'bamboo-1',selectable:true}]},
 {id:'opponent',tiles:[{id:'masked-seat-2-0',face:'back',pose:'standing'}]},
]}, {anchors:{hand:handEl,opponent:opponentEl},animate:false});
// confirmed next revision: event:{id:'turn-1-discard',kind:'discard',tileId:'public-local-1'}
// on unmount:
kit.destroy();
```


### S3 이동 연출 연결
- 연속 revision의 확정 사건만 FLIP과 onImpact를 재생한다. `setView(view,{anchors,event,presentedTileIds,presentedEventIds})`로 공용 FX 비행/드래그가 소유하는 패 이동을 제외한다. 참새작 패 비행은 공용 FX를 사용하고 패의 자체 FLIP 중복을 제외한다. 세부 표현 계약은 [FX-GUIDE.md](FX-GUIDE.md) 참조.
