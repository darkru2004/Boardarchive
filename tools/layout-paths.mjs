import {readFileSync} from 'node:fs';
const moved=JSON.parse(readFileSync(new URL('./layout-paths.json',import.meta.url),'utf8'));
const reverse=new Map(Object.entries(moved).map(([before,after])=>[after,before]));
export function legacyPath(path){
 if(reverse.has(path))return reverse.get(path);
 if(path.startsWith('sdk/core/'))return path.slice(4);
 if(path.startsWith('sdk/src/'))return path.slice(4);
 if(path.startsWith('sdk/assets/'))return path.slice(4);
 if(path.startsWith('sdk/docs/'))return path.slice(4);
 if(path.startsWith('platform/core/')||path.startsWith('platform/src/'))return path.slice(9);
 if(path.startsWith('games/')&&path.split('/').length===3)return 'games/'+path.split('/').pop();
 if(path.startsWith('games/duel-family/shared/'))return path.replace('games/duel-family/shared/','games/duel/');
 return path;
}
