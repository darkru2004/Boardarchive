# 카드 SDK — 현행 진입점

2026-12-06, 코드 확인 `c3fd1f49638778ded32c5d638ef99c8d64eee2dd`. [src/card-kit.js](../src/card-kit.js) `createCardKit({root,definitions,backs,resolveArt,numbers,numberMotion,fx,fxOwner,allowDrop,factories,onIntent,onError})`. [core/card-engine.js](../core/card-engine.js) 정의/뒷면/공개 뷰/비율 검증. `mountZone`, `setView`, `inspect`, `connectInput`, `setSelection`, `setSort`, `getAnchor`, `getView`, `refreshLayout`, `cancel`, `dispose`가 실제 반환 API. 상태와 합법성은 게임 소유, SDK는 공개 뷰만 받는다. 카드 원래 비율·자산 ID 보존, 기본 5:7은 정의에 비율이 없을 때만. `fxOwner` 기본 game, 중복 FX/SFX 금지. 드롭 기본 거부, 게임 판정과 클릭/키보드 경로 보존. 종료 시 dispose. 실제 입력 어댑터·CSS와 대상 게임 적용 범위는 소스 및 브라우저 검증 필요.

[과거 상세 계약 원본](https://github.com/darkru2004/Boardarchive/blob/c3fd1f49638778ded32c5d638ef99c8d64eee2dd/docs/CARD-ENGINE.md) 및 [단계별 이력](HISTORY.md). 옛 미구현/병합 금지 표기는 현행 상태가 아니다.
