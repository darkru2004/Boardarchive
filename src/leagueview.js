// Retired club competition: old entry points now use the official Super League.
export async function clubLeagueView(app,root){return (await import('./super-leagueview.js')).superLeagueView(app,root);}
