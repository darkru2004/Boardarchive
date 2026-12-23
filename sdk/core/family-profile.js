// Device-local family profiles. No login, real names, photographs or server account required.
import { uuid, ID_RE } from './schema.js';
export const FAMILY_KEY = 'familyProfiles.v1';
export const PROFILE_COLORS = Object.freeze(['#2a7de1','#a44983','#357c68','#aa6736','#6753a4','#806848']);
export const PROFILE_ICONS = Object.freeze(['🐻','🐰','🦊','🐱','🐼','🐯','★','◆']);
export function cleanProfileName(value) {
  if(typeof value!=='string')return null;
  const name=value.trim().normalize('NFC');
  return name.length>0&&name.length<=12&&/^[\p{L}\p{N} _-]+$/u.test(name)?name:null;
}
// Strict public projection. Extra fields (local IDs, photos, email, history) never leave this helper.
export function profileBadge(value) {
  const name=cleanProfileName(value?.name);
  if(!name||!PROFILE_COLORS.includes(value?.color)||!PROFILE_ICONS.includes(value?.initial))return null;
  const avatarCharacterId=value.avatarCharacterId;
  return {name,color:value.color,initial:value.initial,...(typeof avatarCharacterId==='string'&&ID_RE.test(avatarCharacterId)?{avatarCharacterId}:{})};
}
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{8,80}$/.test(id);
export function validateFamily(value) {
  if(value?.v!==1||!Array.isArray(value.profiles)||value.profiles.length!==2)return null;
  const profiles=value.profiles.map(p=>{const badge=profileBadge(p);return badge&&validId(p.id)?{id:p.id,...badge}:null;});
  if(profiles.some(p=>!p)||profiles[0].id===profiles[1].id||!profiles.some(p=>p.id===value.activeId))return null;
  return {v:1,activeId:value.activeId,profiles};
}
export function newFamily() {
  const profiles=[{id:uuid(),name:'아빠',color:PROFILE_COLORS[0],initial:PROFILE_ICONS[0]},
    {id:uuid(),name:'딸',color:PROFILE_COLORS[1],initial:PROFILE_ICONS[1]}];
  return {v:1,activeId:profiles[0].id,profiles};
}
export async function loadFamily(storage) {return validateFamily(await storage.get('settings',FAMILY_KEY));}
export async function saveFamily(storage,value) {
  const next=validateFamily(value);if(!next)throw Error('프로필 정보가 올바르지 않아요.');
  await storage.put('settings',FAMILY_KEY,next);return next;
}
export const activeFamilyProfile=family=>family?.profiles?.find(p=>p.id===family.activeId)||null;
export const activeBadge=family=>profileBadge(activeFamilyProfile(family));
// Guest transport slots are mapped to game seats by guest index, never by array position.
export function attachFamilyBadges(seats,local,guests=[]) {
  return seats.map(s=>{
    const badge=profileBadge(s.human?local:s.remote?guests[s.guest]:null);
    const role=(s.human?local:s.remote?guests[s.guest]:null)?.role;
    return badge?{...s,name:badge.name,profileBadge:badge,...(validFamilyRole(role)?{familyRole:role}:{})}:s;
  });
}

export const FAMILY_ROLES=Object.freeze(['parent','child']);
export const validFamilyRole=role=>FAMILY_ROLES.includes(role);
export function localFamilyIdentity(family){
  const p=activeFamilyProfile(family),i=family?.profiles?.findIndex(x=>x.id===p?.id);
  return p&&validFamilyRole(FAMILY_ROLES[i])?{...p,role:FAMILY_ROLES[i]}:null;
}
export function wireFamilyProfile(value){
  const badge=profileBadge(value);if(!badge)return null;
  // Portrait selection is device-local; keep the existing network contract unchanged.
  const {name,color,initial}=badge;
  return {name,color,initial,...(validFamilyRole(value.role)?{role:value.role}:{})};
}
