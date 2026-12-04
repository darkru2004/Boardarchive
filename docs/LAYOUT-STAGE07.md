# Stage 07 — PANEL & MENU SYSTEM
2026-12-04 | layout-engine-v1 | 독립 개발; 기존 게임, HOST, main 미수정.

## API 및 사용
```js
import {createLayoutPreferences,createLayoutMenu} from './layout-panels.js';
const prefs=createLayoutPreferences({storage,scope:'local-profile',gameId:'uno',
  recommendation:{preferredOrientation:'portrait'}});
const layout=createLayout({root,viewportRoot,preset:'hand',zones,
  preferences:prefs.get(),onPreferenceChange:(_,delta)=>prefs.setGame(delta)});
const menu=createLayoutMenu({layout,mount:menuMount,fullscreenTarget:gameShell});
 // mount must be outside the managed grid, inside fullscreenTarget if applicable.
 // On exit: menu.dispose();layout.dispose();
```
- layout.getPreferences(): immutable copy. onPreferenceChange(effective,delta) supplies exact changed fields; persist delta, not inherited values. Original single-argument listeners compatible.
- Settings adapter: injected synchronous storage (localStorage-compatible), versioned namespace layout:v1:<scope>:global / game:<gameId>; game override > global > recommendation > defaults. Scope is caller-supplied profile identity, not account synchronization. Only density, direction recommendation and declared valid panel IDs/states are persisted. No gameplay data. setGlobal/setGame/resetGame return success boolean; memory remains usable on storage failure. Recreate/read adapter after external changes; live multi-tab synchronization and host settings UI deferred.
- Menu: automatic/expanded/collapsed selector for registered collapsible zones; actual state separate from preference. Required and noncollapsible zones excluded. Existing log/side zones stay in grid and can collapse/reopen. No new global overlay ownership or forced modal. Host must provide separate menu mount and stacking context. Escape, focus return, ARIA labels, stable menu rows, 44px touch controls. Existing grid reopen button still works.
- Fullscreen adapter: native browser capability checks, direct user-click requests, pending guard, foreign fullscreen owner protection, browser state confirmation, rejection handling, fullscreenchange listener removal. Unsupported browser retains normal layout. No forced rotation; orientation is recommendation only. Dispose does not forcibly exit a fullscreen session; host owns overall exit.
- Styles opt-in and scoped; theme engine owns appearance. Fullscreen/menu actual placement, native safe-area integration and mobile visual quality remain for LAB/host pilot. No dedicated new modal or drawer renderer; existing host owns overlays.
- Added tests/layout-menu.test.mjs and tests/layout-menu.browser.py. Executed branch JS test bodies in isolate (module wrappers removed): Stage07 38, prior regression 4489, total 4527 assertions. Real browser test written, not run; no claim of native fullscreen or physical device validation. No main merge/deploy.
- Stage08: independent LAYOUT LAB, actual device viewport presets, panel interaction, hand and seat fixtures, visual inspection, browser tests where environment permits.
