// V4-only explicit control maps for games without native role annotations.
// No blanket button tagging: dice, cards, tokens, cells, board areas stay game-owned.
// The adapter paints directly, never adds data-ui-role or invokes legacy layout CSS.
const maps=Object.freeze({
 // P1: existing UI surfaces only. Cards, rule/status colours, and geometry remain game-owned.
 friday:[
  ['panel-standard','.g-friday .fr-hud,.g-friday .fr-status,.g-friday .fr-dock,.g-friday .fr-gauge,.g-friday .fr-row,.g-friday .fr-preview,.g-friday .fr-handcard:not(.fr-target) .fr-cardinfo'],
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
 draftosaurus:[['button-primary','.d-setup > button,button.d-confirm'],['button-secondary','button.d-reset,.d-map-nav > button']],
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
export function masterRoleMap(gameId){
 const rules=Object.hasOwn(maps,gameId)?maps[gameId]:[];
 return {selector:rules.map(([,s])=>s).join(','),role:node=>rules.find(([,s])=>node?.matches?.(s))?.[0]||null};
}
