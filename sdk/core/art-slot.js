// Indexed art: semantic slot identity must survive partial installs.
export function indexedArt(ctx, group, max) {
  if (!Number.isInteger(max) || max < 1) return [];
  try {
    const exact = typeof ctx?.artAt === 'function';
    const list = exact ? ctx.artAt(group) : ctx?.art?.(group);
    if (!Array.isArray(list) || (!exact && list.length !== max)) return [];
    return Array.from(list.slice(0,max), u => typeof u === 'string' && u ? u : null);
  } catch { return []; }
}

 // Stored slot identity and registered cover resolution. No writes or migrations.
export function registeredArtNumber(key, prefix, max) {
  if (typeof key !== 'string' || !key.startsWith(prefix)) return null;
  const suffix=key.slice(prefix.length);
  if (!/^\d+$/.test(suffix)) return null;
  const n=Number(suffix);
  return Number.isSafeInteger(n)&&n>=1&&n<=max?n:null;
}
export function requestedArtSlot(group, filename) {
  const name=String(filename).toLowerCase().replace(/\.[a-z0-9]+$/,'');
  const id=group.id.toLowerCase();
  const match=name===id?null:name.startsWith(id+'-')||name.startsWith(id+'_')?name.slice(id.length+1).match(/^(\d+)/):/^\d+$/.test(name)?[name,name]:null;
  if (!match) return group.max===1?1:undefined;
  const n=Number(match[1]);
  return Number.isSafeInteger(n)&&n>=1&&n<=group.max?n:null;
}
export const artCoverKey=entry=>entry.art?.groups?.some(g=>g.id==='cover'&&g.max>=1)?'art:'+entry.id+':cover:01':null;
export function coverSource(entry, portraits) {
  if (portraits?.get('game:'+entry.id)) return 'title';
  const key=artCoverKey(entry);
  return key&&portraits?.get(key)?'slot':'none';
}

// Existing UNO family slots use camelCase semantic names. Preserve exact keys;
// only the filename matcher is case-insensitive. No storage migration.
export const isArtGroupId=id=>typeof id==='string'&&/^[A-Za-z0-9-]{1,40}$/.test(id);
export const isStoredArtKey=key=>typeof key==='string'&&key.length<=80&&/^art:[a-z0-9-]+:[A-Za-z0-9-]{1,40}:\d{2,3}$/.test(key);
