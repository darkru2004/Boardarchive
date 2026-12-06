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
