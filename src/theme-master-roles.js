// V4-only explicit control maps for games without native role annotations.
// No blanket button tagging: dice, cards, tokens, cells, board areas stay game-owned.
// The adapter paints directly, never adds data-ui-role or invokes legacy layout CSS.
const maps=Object.freeze({
 // P1: existing UI surfaces only. Cards, rule/status colours, and geometry remain game-owned.
 friday:[
  ['panel-standard','.g-friday .fr-hud,.g-friday .fr-status,.g-friday .fr-dock,.g-friday .fr-gauge,.g-friday .fr-row,.g-friday .fr-preview,.g-friday .fr-offer,.g-friday .fr-handcard:not(.fr-target) .fr-cardinfo'],
  ['counter-score','.g-friday .fr-gnum > span']
 ],
 ohanami:[
  ['panel-standard','.ohanami-v2 .oh-head,.ohanami-v2 .oh-hand-status,.ohanami-v2 .oh-review,.ohanami-v2 .oh-preview'],
  ['panel-player','.ohanami-v2 .oh-opp'],
  ['counter-score','.ohanami-v2 .oh-head-score,.ohanami-v2 .oh-opp-score'],
  ['counter-resource','.ohanami-v2 .oh-progress,.ohanami-v2 .oh-range'],
  ['panel-modal','.ohanami-v2 .oh-help,.ohanami-v2 .oh-score-detail'],
  ['button-secondary','.ohanami-v2 .oh-score-detail > button']
 ],
 sealed:[
  ['panel-standard','.g-sealed .sl-panel,.se2-root .se2-panel'],
  ['counter-resource','.g-sealed .sl-case-meter,.se2-root .se2-meter'],
  ['panel-modal','.g-sealed dialog.sl-dialog'],
  ['button-secondary','.g-sealed .sl-tabs > button,.se2-root button[data-lab-clear],.se2-root button[data-lab-hint]'],
  ['button-primary','.se2-root button[data-lab-next],.se2-root button[data-lab-submit]']
 ],
 labyrinth:[['button-primary','.g-labyrinth button[data-start]'],['button-secondary','.g-labyrinth button[data-mode],.g-labyrinth button[data-help],.g-labyrinth button.lb-rotate']],
 'las-vegas':[['button-primary','.lv-setup > button,.lv-actions > button'],['button-secondary','.lv-top > button,.lv-help > button,.lv-choices > button:not(.lv-casino):not(.lv-box-token):not(.lv-box-pile)']],
 'suzume-jong':[['button-primary','.sj-panel > button.sj-primary,.sj-controls > button.sj-primary'],['button-secondary','.sj-head > button,.sj-panel > button:not(.sj-primary),.sj-controls > button:not(.sj-primary)']],
 yahtzee:[['button-primary','button.yz-roll,button.yz-bank'],['button-secondary','button.yz-info,button.yz-pause']],
 draftosaurus:[['button-primary','.g-drafto .d-setup > button,.g-drafto button.d-confirm,.g-drafto button.d-roll-button,.g-drafto button.d-roll-close'],['button-secondary','.g-drafto button.d-reset,.g-drafto .d-map-nav > button,.g-drafto .d-zoom > button,.g-drafto .d-marine-buttons > button'],['panel-player','.g-drafto button.d-player'],['panel-standard','.g-drafto .d-setup,.g-drafto .d-status,.g-drafto .d-die'],['bubble-speech','.g-drafto .d-speech'],['panel-modal','.g-drafto .d-roll-tray']],
 cascadia:[['button-primary','.ca-setup-grid > button,button.ca-confirm'],['button-secondary','.ca-top > button,.ca-zoom > button,.ca-actions > button:not(.ca-confirm),button.ca-close']],
 'cant-stop':[['button-primary','.cs-setup > button.cs-primary,.cs-actions > button.cs-primary'],['button-secondary','.cs-setup > button:not(.cs-primary),.cs-top > button,.cs-actions > button:not(.cs-primary):not(.cs-bank),.cs-overlay > button']],
 '7-wonders-duel':[['button-primary','.g-duel button.duel-finish'],['button-secondary','.g-duel .duel-status > button']],
 'duel-middle-earth':[['button-primary','.g-duel button.duel-finish'],['button-secondary','.g-duel .duel-status > button']],
 'machi-koro-2':[['button-primary','.mk-start > button.mk-primary,.mk-dock > button.mk-primary'],['button-secondary','.mk-head > button,.mk-dock > button:not(.mk-primary),.mk-panel-head > button']],
 'palm-island':[['button-primary','.pi-board > button,.pi-footer > button.on'],['button-secondary','.pi-dialog > button,.pi-footer > button:not(.on),.pi-dock > button']],
 'food-chain-island':[['button-primary','.fci-hud button[data-action="setup"],.fci-sea > button[data-action="end"],.fci-actions > button[data-action="end"]'],['button-secondary','.fci-hud button:not([data-action="setup"]),.fci-controls > button,.fci-sheet > button,.fci-camera-tools > button,.fci-actions > button:not([data-action="end"]),button.fci-menu']],
 'railroad-ink':[['button-primary','button.ri-end'],['button-secondary','.ri-zoom > button,.ri-actions > button']],
 'for-northwood':[['button-primary','.nw-controls > button[data-options]'],['button-secondary','.nw-info[data-info]']],
 'tiny-towns':[['button-secondary','.tt-top > button,.tt-panel > button:not(.tt-card)']]
});
// P2-P4: role-only additions. Existing native roles take precedence in theme-adapter.
// Never tag board/card faces, dice, tiles, token art, player-coloured casino borders,
// score-sheet cells or rule-coloured destinations. No style or layout writes here.
const surfaceMaps=Object.freeze({
  "labyrinth": [
    [
      "panel-player",
      ".lb-player"
    ],
    [
      "panel-standard",
      ".lb-status"
    ],
    [
      "panel-log",
      ".lb-log"
    ]
  ],
  "suzume-jong": [
    [
      "panel-player",
      ".sj-player"
    ],
    [
      "panel-modal",
      ".sj-panel"
    ],
    [
      "counter-score",
      ".sj-seat-score,.sj-win-score"
    ]
  ],
  "yahtzee": [
    [
      "panel-player",
      ".yz-player"
    ],
    [
      "counter-score",
      ".yz-total"
    ],
    [
      "panel-modal",
      ".yz-dialog"
    ]
  ],
  "draftosaurus": [
    [
      "panel-modal",
      ".d-score-dialog"
    ],
    [
      "counter-score",
      ".d-score-total"
    ],
    [
      "button-secondary",
      "button.d-score-close,.d-score-tabs > button"
    ]
  ],
  "cascadia": [
    [
      "panel-standard",
      ".ca-head"
    ],
    [
      "panel-modal",
      ".ca-panel"
    ]
  ],
  "cant-stop": [
    [
      "panel-modal",
      ".cs-roll-panel"
    ]
  ],
  "7-wonders-duel": [
    [
      "panel-player",
      ".g-duel .duel-seat"
    ],
    [
      "panel-standard",
      ".g-duel .duel-panel:not(.duel-seat),.g-duel .duel-status"
    ],
    [
      "counter-score",
      ".g-duel .duel-count"
    ],
    [
      "panel-log",
      ".g-duel .duel-log"
    ],
    [
      "panel-modal",
      ".g-duel dialog"
    ]
  ],
  "duel-middle-earth": [
    [
      "panel-player",
      ".g-duel .duel-seat"
    ],
    [
      "panel-standard",
      ".g-duel .duel-panel:not(.duel-seat),.g-duel .duel-status"
    ],
    [
      "counter-score",
      ".g-duel .duel-count"
    ],
    [
      "panel-log",
      ".g-duel .duel-log"
    ],
    [
      "panel-modal",
      ".g-duel dialog"
    ]
  ],
  "machi-koro-2": [
    [
      "panel-modal",
      ".mk-panel"
    ]
  ],
  "palm-island": [
    [
      "panel-modal",
      ".pi-dialog"
    ]
  ],
  "food-chain-island": [
    [
      "panel-standard",
      ".fci-status"
    ],
    [
      "panel-modal",
      ".fci-sheet"
    ]
  ],
  "railroad-ink": [
    [
      "panel-log",
      ".ri-log-panel"
    ]
  ],
  "for-northwood": [
    [
      "panel-standard",
      ".nw-status"
    ],
    [
      "panel-modal",
      ".nw-dialog"
    ]
  ],
  "tiny-towns": [
    [
      "panel-modal",
      ".tt-panel"
    ],
    [
      "panel-standard",
      ".tt-result-detail"
    ],
    [
      "counter-score",
      ".tt-live-score-value"
    ]
  ],
  "nothanks": [
    [
      "panel-player",
      ".nt-seat"
    ],
    [
      "panel-standard",
      ".nt-result"
    ],
    [
      "panel-log",
      ".nt-log"
    ],
    [
      "bubble-speech",
      ".nt-say"
    ]
  ],
  "splendor": [
    [
      "panel-standard",
      ".sp-dock"
    ],
    [
      "panel-log",
      ".sp-log"
    ]
  ],
  "patchwork": [
    [
      "panel-modal",
      ".pw-log-dialog"
    ]
  ],
  "qwirkle": [
    [
      "panel-player",
      ".qw-player"
    ],
    [
      "counter-score",
      ".qw-score"
    ],
    [
      "panel-standard",
      ".qw-info"
    ],
    [
      "bubble-speech",
      ".qw-speech"
    ]
  ],
  "skyjo": [
    [
      "panel-standard",
      ".sk-header,.sk-info"
    ],
    [
      "panel-log",
      ".sk-log"
    ]
  ],
  "lama": [
    [
      "panel-standard",
      ".lm-status,.lm-header"
    ]
  ],
  "six-nimmt": [
    [
      "panel-standard",
      ".sn-header,.sn-status"
    ]
  ],
  "sushigo": [
    [
      "panel-standard",
      ".sg-top"
    ]
  ],
  "azul": [
    [
      "panel-standard",
      ".az-panel"
    ],
    [
      "panel-log",
      ".az-log"
    ]
  ],
  "kingdomino": [
    [
      "panel-standard",
      ".kd-dock"
    ],
    [
      "panel-modal",
      ".kd-sheet"
    ]
  ],
  "regicide-inferno": [
    [
      "panel-standard",
      ".ri-dock"
    ],
    [
      "panel-modal",
      ".ri-sheet"
    ]
  ],
  "sprawlopolis": [
    [
      "panel-standard",
      ".sr-dock"
    ],
    [
      "panel-log",
      ".sr-log"
    ]
  ],
  "maquis": [
    [
      "panel-standard",
      ".mq-top"
    ]
  ],
  "exploding-kittens": [
    [
      "panel-modal",
      ".ek-sheet"
    ]
  ],
  "uno": [
    [
      "panel-standard",
      ".un-status"
    ],
    [
      "panel-modal",
      ".un-sheet"
    ]
  ],
  "the-game": [
    [
      "panel-standard",
      ".tg-head,.tg-info"
    ],
    [
      "panel-log",
      ".tg-log"
    ]
  ],
  "point-salad": [
    [
      "panel-standard",
      ".ps-top,.ps-status,.ps-panel"
    ],
    [
      "panel-log",
      ".ps-log"
    ]
  ],
  "thirteen-clues": [
    [
      "panel-standard",
      ".tc-actions"
    ]
  ],
  "flash-point": [
    [
      "panel-standard",
      ".fp-stats,.fp-activebar"
    ]
  ],
  "embalming-girl": [
    [
      "panel-modal",
      ".eg-card-modal"
    ],
    [
      "button-secondary",
      "button.eg-modal-close"
    ]
  ],
  "onirim": [
    [
      "button-secondary",
      ".on-info-tools > button,.on-dock-buttons > button:not([data-ui-role])"
    ],
    [
      "counter-resource",
      ".on-turn"
    ],
    [
      "panel-log",
      ".on-log"
    ]
  ],
  "qwixx": [
    [
      "panel-log",
      ".qx-log"
    ],
    [
      "counter-score",
      ".qx-score"
    ]
  ],
  "orchard": [
    [
      "panel-standard",
      ".harvest-ui > header"
    ]
  ],
  "grove": [
    [
      "panel-standard",
      ".harvest-ui > header"
    ]
  ],
  "forage": [
    [
      "panel-standard",
      ".harvest-ui > header"
    ]
  ],
  "ticket-to-ride": [
    [
      "panel-standard",
      ".g-ticket-to-ride .mapbar"
    ]
  ],
  "flip7": [
    [
      "panel-standard",
      ".f7-top"
    ],
    [
      "counter-resource",
      ".f7-round"
    ]
  ]
});
export function masterRoleMap(gameId){
 const rules=[...(Object.hasOwn(maps,gameId)?maps[gameId]:[]),...(Object.hasOwn(surfaceMaps,gameId)?surfaceMaps[gameId]:[])];
 return {selector:rules.map(([,s])=>s).join(','),role:node=>rules.find(([,s])=>node?.matches?.(s))?.[0]||null};
}
