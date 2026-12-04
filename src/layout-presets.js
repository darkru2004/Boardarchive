// Stage 05: pure profiles, no DOM or game rule dependency.
const PRESET_DEFS = {
  "board": {
    "primary": "board",
    "order": [
      "status",
      "board",
      "actions",
      "inventory",
      "objectives",
      "hand",
      "opponents",
      "deck",
      "dialogue",
      "log"
    ],
    "main": [
      "board"
    ],
    "top": [
      "status"
    ],
    "bottom": [
      "hand"
    ],
    "ratio": 0.7,
    "growSide": "actions",
    "portraitOrder": [
      "status",
      "board",
      "actions",
      "hand",
      "inventory",
      "objectives",
      "opponents",
      "deck",
      "dialogue",
      "log"
    ]
  },
  "workbench": {
    "primary": "board",
    "order": [
      "status",
      "market",
      "board",
      "inventory",
      "actions",
      "opponents",
      "objectives",
      "hand",
      "deck",
      "dialogue",
      "log"
    ],
    "main": [
      "board"
    ],
    "top": [
      "status"
    ],
    "bottom": [],
    "ratio": 0.57,
    "growSide": "market"
  },
  "market": {
    "primary": "market",
    "order": [
      "status",
      "market",
      "inventory",
      "board",
      "actions",
      "opponents",
      "hand",
      "deck",
      "objectives",
      "dialogue",
      "log"
    ],
    "main": [
      "market"
    ],
    "top": [
      "status"
    ],
    "bottom": [
      "hand"
    ],
    "ratio": 0.65,
    "growSide": "board"
  },
  "hand": {
    "primary": "hand",
    "order": [
      "status",
      "opponents",
      "deck",
      "board",
      "dialogue",
      "hand",
      "actions",
      "inventory",
      "market",
      "objectives",
      "log"
    ],
    "main": [
      "hand",
      "deck",
      "board"
    ],
    "top": [
      "status"
    ],
    "bottom": [],
    "ratio": 0.69,
    "growSide": "opponents"
  },
  "social": {
    "primary": "opponents",
    "order": [
      "status",
      "opponents",
      "dialogue",
      "board",
      "market",
      "inventory",
      "hand",
      "actions",
      "deck",
      "objectives",
      "log"
    ],
    "main": [
      "opponents",
      "dialogue"
    ],
    "top": [
      "status"
    ],
    "bottom": [
      "hand"
    ],
    "ratio": 0.59,
    "growSide": "board"
  },
  "puzzle": {
    "primary": "board",
    "order": [
      "status",
      "objectives",
      "board",
      "hand",
      "inventory",
      "actions",
      "market",
      "deck",
      "opponents",
      "dialogue",
      "log"
    ],
    "main": [
      "board"
    ],
    "top": [
      "status"
    ],
    "bottom": [],
    "ratio": 0.74,
    "growSide": "hand",
    "portraitOrder": [
      "status",
      "objectives",
      "board",
      "hand",
      "actions",
      "inventory",
      "market",
      "deck",
      "opponents",
      "dialogue",
      "log"
    ]
  },
  "battle": {
    "primary": "board",
    "order": [
      "status",
      "opponents",
      "board",
      "deck",
      "hand",
      "actions",
      "inventory",
      "objectives",
      "market",
      "dialogue",
      "log"
    ],
    "main": [
      "board",
      "deck"
    ],
    "top": [
      "status"
    ],
    "bottom": [
      "hand"
    ],
    "ratio": 0.64,
    "growSide": "actions"
  },
  "dice": {
    "primary": "board",
    "order": [
      "status",
      "actions",
      "inventory",
      "board",
      "opponents",
      "objectives",
      "market",
      "hand",
      "deck",
      "dialogue",
      "log"
    ],
    "main": [
      "board"
    ],
    "top": [
      "status"
    ],
    "bottom": [],
    "ratio": 0.67,
    "growSide": "actions"
  }
};
export const LAYOUT_PRESETS=Object.freeze(Object.keys(PRESET_DEFS));
export const LAYOUT_MODES=Object.freeze(["compact-portrait","portrait","compact-landscape","tablet-portrait","tablet-landscape","desktop","desktop-wide"]);
export function resolveLayoutPreset(id,mode,override={}){
 if(!Object.hasOwn(PRESET_DEFS,id))throw new RangeError("unknown layout preset: "+id);
 if(!LAYOUT_MODES.includes(mode))throw new RangeError("unknown layout mode: "+mode);
 const def=PRESET_DEFS[id],short=mode==="compact-landscape",portrait=mode.endsWith("portrait");
 let p={primary:def.primary,order:[...(portrait?(def.portraitOrder??def.order):def.order)],main:[...def.main],top:[...def.top],bottom:portrait?["actions"]:short?[]:[...def.bottom],mainRatio:def.ratio,forceStack:portrait,growSide:def.growSide};
 if(portrait&&id==="hand"){p.top=["status","opponents"];p.bottom=["actions"];}
 if(short&&id==="social")p.main=["opponents"];
 if(short&&id==="battle")p.main=["board"];
 if(short&&id==="hand")p.main=["hand","deck"];
 if(mode==="tablet-portrait"){p.forceStack=false;p.allowPortraitSplit=true;p.mainRatio=.58;}
 if(mode==="desktop-wide")p.mainRatio=Math.min(.78,p.mainRatio+.03);
 p={...p,...override};
 for(const k of ["order","main","top","bottom"]){if(!Array.isArray(p[k])||p[k].some(x=>typeof x!=="string")||new Set(p[k]).size!==p[k].length)throw new TypeError("invalid profile "+k);p[k]=Object.freeze([...p[k]]);}
 if(typeof p.primary!=="string"||!Number.isFinite(p.mainRatio)||p.mainRatio<=0||p.mainRatio>=1)throw new RangeError("invalid profile geometry");
 if(p.top.some(x=>p.bottom.includes(x)))throw new TypeError("zone in both top and bottom");
 return Object.freeze(p);
}

export function applyPresetZones(id,mode,zones){
 const p=resolveLayoutPreset(id,mode),short=mode==="compact-landscape",compact=mode.startsWith("compact"),portrait=mode.endsWith("portrait");
 const small={status:[0,44],actions:[0,44],board:[180,short?180:200],market:[140,short?88:104],hand:[140,short?84:110],opponents:[120,short?48:68],inventory:[100,44],objectives:[110,56],deck:[90,56],dialogue:[100,44],log:[100,64]};
 const large={status:[0,44],actions:[0,48],board:[220,280],market:[180,160],hand:[180,150],opponents:[160,108],inventory:[140,70],objectives:[150,90],deck:[120,84],dialogue:[140,64],log:[140,100]};
 const defaults=compact||portrait?small:large;
 const out=Object.create(null);
 for(const [key,s] of Object.entries(zones)){
  const [w,h]=defaults[key]??[0,0];
  const minWidth=s.minWidth??Math.min(w,s.maxWidth??Infinity),minHeight=s.minHeight??Math.min(h,s.maxHeight??Infinity);
  const priority=s.priority??(key===p.primary?100:["actions","status"].includes(key)?95:["hand","board","market"].includes(key)?85:key==="log"?10:50);
  out[key]={...s,minWidth,minHeight,priority};
 }
 return out;
}
