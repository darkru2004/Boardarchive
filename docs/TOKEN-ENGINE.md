# 토큰 SDK — 현행 진입점

2026-12-06, 코드 확인 `c3fd1f49638778ded32c5d638ef99c8d64eee2dd`. [src/token-host.js](../src/token-host.js) `createTokenHost`, 게임에서 `ctx.tokens.mount(element,options)` 사용 검토. 직접 진입점 [src/token-engine.js](../src/token-engine.js) `mountTokenEngine`; 모델은 [core/token-model.js](../core/token-model.js). `setView`, `setSelection`, `cancel`, `destroy`, `requestIntent`, `getRevision`, `getAnchorRect`, `getInteractionTarget`, `stats`, `setPreferences`가 실제 반환 API. 공개 구성물만 전달; 안정 ID, 수량, 위치와 기존 의미색을 보존한다. 게임별 아트 우선, 공용/코드 fallback. 연출·수량·입력 어댑터는 기존 SDK 재사용, 게임이 합법성 판정. 호스트가 인스턴스 수명과 정리를 관리한다. 특정 타이틀의 실제 적용과 품질은 별도 검증.

[호스트 통합 상세](TOKEN-ENGINE.md), [과거 상세 계약 원본](https://github.com/darkru2004/Boardarchive/blob/c3fd1f49638778ded32c5d638ef99c8d64eee2dd/docs/TOKEN-ENGINE.md) 및 [단계별 이력](HISTORY.md).

## 호스트·아트 계약
게임별 아트 우선, 공용 art:token-engine:<id>:01, CSS/SVG fallback. tint/resource/owner/none, base round/square/hex, 공개 상태 배지 및 tray 지원은 실제 모델·렌더러 확인. 원본 색 변경은 명시 opt-in. 게임별 FX 중복 금지. 이전 호스트 및 LAB 검증 원문:
- [TOKEN-ENGINE-HOST-INTAKE](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/TOKEN-ENGINE-HOST-INTAKE.md)
