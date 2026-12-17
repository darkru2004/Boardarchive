// Official archive: read-only projections over existing records and Super League saves.
// Do not migrate/delete originals, change schema, or copy league matches into records.
import {validateRecord} from './schema.js';
export const OFFICIAL_FROM='2026-12-16T05:19:01.000Z';
export const OFFICIAL_UNLOCKS='unlocked.official.v1';
const epoch=Date.parse(OFFICIAL_FROM);
const after=at=>Number.isFinite(Date.parse(at))&&Date.parse(at)>=epoch;
const valid=r=>{try{return !validateRecord(r).length;}catch{return false;}};
export function isOfficialRecord(r){
 return valid(r)&&!r.clubCup&&after(r.at)&&!['practice','test','preseason','legacy'].includes(r.recordClass);
}
export const officialRecords=records=>records.filter(isOfficialRecord);
export const preseasonRecords=records=>records.filter(r=>!isOfficialRecord(r));
// Grandfather the first completed, human-played Azul season. No device-specific UUID in the public repo.
export function seasonClasses(seasons){
 seasons=seasons.filter(s=>s&&typeof s.id==='string');
 const first=seasons.filter(s=>s.gameId==='azul'&&s.human===true&&s.round===15&&s.completedAt&&!after(s.createdAt)&&!['practice','test','preseason','legacy'].includes(s.recordClass))
  .slice().sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)||a.id.localeCompare(b.id))[0];
 return new Map(seasons.map(s=>[s.id,['practice','test'].includes(s.recordClass)?'practice':['preseason','legacy'].includes(s.recordClass)?'preseason':s.id===first?.id||after(s.createdAt)?'official':'preseason']));
}
