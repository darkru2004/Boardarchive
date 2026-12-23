// Retired ID reserved solely for historical compatibility. No playable game.
export const meta={id:'carcassonne',name:'카르카손',version:'0.1.0',compatVersion:1,players:{min:1,max:5},retired:true};
export function mount(container){const p=document.createElement('p');p.textContent='개발 중단된 게임입니다.';container.append(p);return {destroy(){p.remove()}};}
export default {meta,mount};
