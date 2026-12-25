# BOARD ARCHIVE — 엔진·레거시 참고

신규 개발 필독 아님. 기존 코드를 참고하여 필요한 로직/효과만 게임 소유 HTML에 내장한다. 공용 UI·테마·아트 API의 런타임 의존성은 신규에서 금지. 데이터/통신만 [연동 계약](INTEGRATION.md)에 따름. 기존 모듈은 보존하고 최신 실제 API 확인 후 승인 범위 내 수정한다.

| 기능 | 실제 소스 경로 (저장소 루트 기준) |
|---|---|
| 실행·저장·입력 | `sdk/core/runner.js`, `sdk/core/schema.js`, `sdk/core/compat.js`, `sdk/core/storage.js` |
| 카드·타일 | `sdk/src/card-kit.js`, `sdk/src/tile-kit.js` |
| 판·조작 | `sdk/src/board-space-map.js`, `sdk/src/board-space-grid.js`, `sdk/src/board-drag.js`, `sdk/core/board-slide.js` |
| 토큰·주사위·숫자 | `sdk/src/token-host.js`, `sdk/src/dice-presenter.js`, `sdk/src/number-kit.js` |
| FX/SFX·대사 | `sdk/src/fx.js`, `sdk/src/fxscenes.js`, `sdk/core/sounds.json`, `sdk/core/dialogue.js`, `sdk/data/dialogue/` |
| 기존 테마·UI·아트 | `sdk/core/theme-master.js`, `sdk/src/theme-host.js`, `sdk/src/layout-host.js`, `sdk/assets/`, `sdk/src/art.js`, `sdk/core/assets.js` |
| 기존 AI/네트워크 | `sdk/core/runner.js`, `sdk/core/netplay.js`, `sdk/core/online-link.js`, `platform/src/netroom.js` |

레거시의 고정 슬롯은 `ctx.artAt?.(group)?.[slot - 1] ?? null`로 번호 보존, `ctx.art(group)`는 누락 압축 배열이다. 신규 HTML은 별도 아트 JSON 설치 불필요. 기존 코드·규칙·아트·프로토콜·저장 유지. `tools/new-game-start.mjs`는 레거시 전용 읽기 전용 스캐폴드다.

## 기존 엔진 상세 원문 (고정 SHA)

- [ART-STANDARD.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/ART-STANDARD.md)
- [BOARD-INTERACTION-ENGINE.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/BOARD-INTERACTION-ENGINE.md)
- [CARD-ENGINE.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/CARD-ENGINE.md)
- [DIALOGUE-GUIDE.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/DIALOGUE-GUIDE.md)
- [DICE-INTEGRATION.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/DICE-INTEGRATION.md)
- [FX-ANNOUNCE.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/FX-ANNOUNCE.md)
- [FX-GUIDE.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/FX-GUIDE.md)
- [MULTIPLAYER-STANDARD.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/MULTIPLAYER-STANDARD.md)
- [NETWORK-ENGINE.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/NETWORK-ENGINE.md)
- [NUMBER-KIT.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/NUMBER-KIT.md)
- [SDK-1.0-DEVELOPMENT.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/SDK-1.0-DEVELOPMENT.md)
- [SDK-NEW-GAME-CHECKLIST.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/SDK-NEW-GAME-CHECKLIST.md)
- [THEME-STANDARD.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/THEME-STANDARD.md)
- [TILE-ENGINE.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/TILE-ENGINE.md)
- [TOKEN-ENGINE.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/TOKEN-ENGINE.md)
- [README.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/labs/multiplayer/README.md)
- [README.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/tools/fxkit/README.md)

원문은 삭제된 정보의 보존본이며 기존 모듈 계약/실험/참고를 위한 것이다. 신규 개발 착수에는 [DEVELOPMENT](DEVELOPMENT.md)·[INTEGRATION](INTEGRATION.md)·[VALIDATION](VALIDATION.md)을 사용한다.
