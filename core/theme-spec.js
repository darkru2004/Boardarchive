// THEME ENGINE V2 — stage 2 contract. Not used by production renderers yet.
// Only presentation tokens; never mutate game state or semantic game colors.
const freezeDeep=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freezeDeep);Object.freeze(o)}return o};
export const THEME_SPEC_VERSION=2;
export const THEME_PROFILES=freezeDeep({
  "classic": {
    "id": "classic",
    "family": "ornate",
    "label": "클래식",
    "palette": {
      "bg": "#231d17",
      "surface": "#3e3023",
      "edge": "#ae8a54",
      "text": "#f6e8ce",
      "accent": "#e1bd79",
      "ink": "#21170c",
      "bubble": "#ead9b6",
      "bubbleInk": "#2a2016",
      "danger": "#8c303b",
      "dangerText": "#ffffff"
    },
    "font": {
      "body": "system-ui,\"Apple SD Gothic Neo\",\"Noto Sans KR\",sans-serif",
      "display": "\"Nanum Myeongjo\", Georgia, serif"
    },
    "number": "classic",
    "dice": {
      "material": "ivory",
      "tray": "wood"
    }
  },
  "casino": {
    "id": "casino",
    "family": "ornate",
    "label": "카지노",
    "palette": {
      "bg": "#112b21",
      "surface": "#1d4534",
      "edge": "#ad9254",
      "text": "#f4ebd7",
      "accent": "#e6c77d",
      "ink": "#16261b",
      "bubble": "#e9d4a8",
      "bubbleInk": "#233126",
      "danger": "#8c303b",
      "dangerText": "#ffffff"
    },
    "font": {
      "body": "system-ui,\"Apple SD Gothic Neo\",\"Noto Sans KR\",sans-serif",
      "display": "\"Nanum Myeongjo\", Georgia, serif"
    },
    "number": "casino",
    "dice": {
      "material": "resin",
      "tray": "felt"
    }
  },
  "retro": {
    "id": "retro",
    "family": "playful",
    "label": "레트로",
    "palette": {
      "bg": "#372a23",
      "surface": "#6a3f31",
      "edge": "#dfa86b",
      "text": "#fff4d7",
      "accent": "#f9d06e",
      "ink": "#36221b",
      "bubble": "#ffe1a0",
      "bubbleInk": "#442c20",
      "danger": "#8c303b",
      "dangerText": "#ffffff"
    },
    "font": {
      "body": "system-ui,\"Apple SD Gothic Neo\",\"Noto Sans KR\",sans-serif",
      "display": "\"Courier New\", monospace"
    },
    "number": "retro",
    "dice": {
      "material": "resin",
      "tray": "wood"
    }
  },
  "casual": {
    "id": "casual",
    "family": "playful",
    "label": "캐주얼",
    "palette": {
      "bg": "#23364b",
      "surface": "#35536a",
      "edge": "#90bdce",
      "text": "#fff8e9",
      "accent": "#f7ca75",
      "ink": "#2e2925",
      "bubble": "#fce4b2",
      "bubbleInk": "#2c3540",
      "danger": "#8c303b",
      "dangerText": "#ffffff"
    },
    "font": {
      "body": "system-ui,\"Apple SD Gothic Neo\",\"Noto Sans KR\",sans-serif",
      "display": "\"Arial Rounded MT Bold\", Arial, sans-serif"
    },
    "number": "casual",
    "dice": {
      "material": "resin",
      "tray": "felt"
    }
  },
  "mystery": {
    "id": "mystery",
    "family": "ornate",
    "label": "미스터리",
    "palette": {
      "bg": "#201e29",
      "surface": "#383343",
      "edge": "#92839e",
      "text": "#f1e8de",
      "accent": "#d7c4a4",
      "ink": "#28232e",
      "bubble": "#e5dacf",
      "bubbleInk": "#2e2837",
      "danger": "#8c303b",
      "dangerText": "#ffffff"
    },
    "font": {
      "body": "system-ui,\"Apple SD Gothic Neo\",\"Noto Sans KR\",sans-serif",
      "display": "\"Nanum Myeongjo\", Georgia, serif"
    },
    "number": "mystery",
    "dice": {
      "material": "stone",
      "tray": "leather"
    }
  },
  "modern": {
    "id": "modern",
    "family": "minimal",
    "label": "모던",
    "palette": {
      "bg": "#20272e",
      "surface": "#34414c",
      "edge": "#8fa9b8",
      "text": "#eef7f8",
      "accent": "#b6e3e5",
      "ink": "#192f38",
      "bubble": "#dcebef",
      "bubbleInk": "#20313a",
      "danger": "#8c303b",
      "dangerText": "#ffffff"
    },
    "font": {
      "body": "system-ui,\"Apple SD Gothic Neo\",\"Noto Sans KR\",sans-serif",
      "display": "system-ui, sans-serif"
    },
    "number": "modern",
    "dice": {
      "material": "resin",
      "tray": "felt"
    }
  },
  "industrial": {
    "id": "industrial",
    "family": "minimal",
    "label": "산업",
    "palette": {
      "bg": "#20282b",
      "surface": "#37464b",
      "edge": "#8c999d",
      "text": "#f2f4e9",
      "accent": "#f0bd66",
      "ink": "#29271d",
      "bubble": "#e0e5dc",
      "bubbleInk": "#273638",
      "danger": "#8c303b",
      "dangerText": "#ffffff"
    },
    "font": {
      "body": "system-ui,\"Apple SD Gothic Neo\",\"Noto Sans KR\",sans-serif",
      "display": "\"Courier New\", monospace"
    },
    "number": "industrial",
    "dice": {
      "material": "metal",
      "tray": "felt"
    }
  },
  "fantasy": {
    "id": "fantasy",
    "family": "ornate",
    "label": "판타지",
    "palette": {
      "bg": "#292036",
      "surface": "#443359",
      "edge": "#a691c4",
      "text": "#f8e9de",
      "accent": "#eccb8e",
      "ink": "#30223e",
      "bubble": "#eedbc3",
      "bubbleInk": "#382744",
      "danger": "#8c303b",
      "dangerText": "#ffffff"
    },
    "font": {
      "body": "system-ui,\"Apple SD Gothic Neo\",\"Noto Sans KR\",sans-serif",
      "display": "\"Nanum Myeongjo\", Georgia, serif"
    },
    "number": "fantasy",
    "dice": {
      "material": "crystal",
      "tray": "leather"
    }
  },
  "nature": {
    "id": "nature",
    "family": "playful",
    "label": "자연·농장",
    "palette": {
      "bg": "#293b27",
      "surface": "#435e35",
      "edge": "#9daf76",
      "text": "#fbf1d7",
      "accent": "#e6ce87",
      "ink": "#263b21",
      "bubble": "#f0e6bc",
      "bubbleInk": "#2d4025",
      "danger": "#8c303b",
      "dangerText": "#ffffff"
    },
    "font": {
      "body": "system-ui,\"Apple SD Gothic Neo\",\"Noto Sans KR\",sans-serif",
      "display": "\"Arial Rounded MT Bold\", Arial, sans-serif"
    },
    "number": "nature",
    "dice": {
      "material": "wood",
      "tray": "wood"
    }
  },
  "vintage": {
    "id": "vintage",
    "family": "ornate",
    "label": "빈티지",
    "palette": {
      "bg": "#3a2e23",
      "surface": "#594633",
      "edge": "#b29a76",
      "text": "#f5e8ce",
      "accent": "#e3bf88",
      "ink": "#38291c",
      "bubble": "#f0dec2",
      "bubbleInk": "#473526",
      "danger": "#8c303b",
      "dangerText": "#ffffff"
    },
    "font": {
      "body": "system-ui,\"Apple SD Gothic Neo\",\"Noto Sans KR\",sans-serif",
      "display": "\"Nanum Myeongjo\", Georgia, serif"
    },
    "number": "vintage",
    "dice": {
      "material": "ivory",
      "tray": "wood"
    }
  }
});
export const THEME_IDS=Object.freeze(Object.keys(THEME_PROFILES));
export const THEME_FAMILIES=freezeDeep({ornate:['classic','casino','mystery','fantasy','vintage'],minimal:['modern','industrial'],playful:['retro','casual','nature']});
export const LEGACY_ALIASES=Object.freeze({tactical:'industrial',mystic:'mystery',farm:'nature'});
// Aliases are read-only lookup candidates, NOT a storage migration.
export function normalizeThemeId(id){return typeof id==='string'?(Object.hasOwn(THEME_PROFILES,id)?id:Object.hasOwn(LEGACY_ALIASES,id)?LEGACY_ALIASES[id]:null):null}
export const RECOMMENDED=freezeDeep({
 'ono-99':'retro','lobo-77':'casino',dos:'retro',
 'for-northwood':'nature',
 'fox-in-the-forest-duet':'nature',
 faraway:'nature',
 'food-chain-island':'nature',
 'palm-island':'nature',
 'railroad-ink':'industrial',
 'machi-koro-2':'classic',
 cascadia:'nature',
 harmonies:'nature',
 'tiny-towns':'nature',
 '7-wonders-duel':'classic','duel-middle-earth':'fantasy',
 kingdomino:'classic',splendor:'classic',patchwork:'classic',qwirkle:'classic','suzume-jong':'classic',
 nothanks:'casino',flip7:'casino',yahtzee:'casino','las-vegas':'casino',uno:'retro','uno-expansion':'retro','uno-all-wild':'retro','uno-no-mercy':'retro','uno-spin':'retro','uno-golf':'retro',skyjo:'retro',
 'exploding-kittens':'casual',sushigo:'casual',lama:'casual','six-nimmt':'casual',
 'ready-set-bet':'casino','the-resistance':'mystery',sealed:'mystery','embalming-girl':'mystery','thirteen-clues':'mystery','the-game':'mystery',
 'project-l':'modern',azul:'modern',qwixx:'modern',
 'flash-point':'industrial','mint-delivery':'industrial',sprawlopolis:'industrial','ticket-to-ride':'industrial',
 onirim:'fantasy','regicide-inferno':'fantasy',labyrinth:'fantasy',draftosaurus:'nature','cant-stop':'nature',bohnanza:'nature','point-salad':'nature',orchard:'nature',grove:'nature',forage:'nature',ohanami:'nature',maquis:'vintage',friday:'vintage'
});
export const AUTO_EXCLUDED=Object.freeze(['loveletter','regicide','qoc','agentdecker','carcassonne']);
// Legacy theme coverage is closed to new IDs. Explicit native allows individual migration.
export function usesNativePresentation(entry){
 const id=entry?.id;
 return entry?.presentationMode==='native'||(typeof id==='string'&&!Object.hasOwn(RECOMMENDED,id)&&!AUTO_EXCLUDED.includes(id));
}
// Geometry is theme-independent. Units px unless stated. Local game layout may override.
export const ROLE_GEOMETRY=freezeDeep({
 'button-normal':{kind:'button',minHeight:44,minWidth:44,padX:10,padY:6,border:2},
 'button-primary':{kind:'button',minHeight:44,minWidth:44,padX:10,padY:6,border:2},
 'button-secondary':{kind:'button',minHeight:44,minWidth:44,padX:10,padY:6,border:2},
 'button-danger':{kind:'button',minHeight:44,minWidth:44,padX:10,padY:6,border:2},
 'panel-screen':{kind:'panel',padding:0,border:0},
 'panel-standard':{kind:'panel',padding:8,border:2},
 'panel-modal':{kind:'panel',padding:12,border:2},
 'panel-player':{kind:'panel',padding:6,border:2},
 'panel-log':{kind:'panel',padding:6,border:2},
 'avatar-frame':{kind:'avatar',size:36,border:2},
 'avatar-active':{kind:'avatar',size:36,border:2},
 'avatar-inactive':{kind:'avatar',size:36,border:2},
 'bubble-speech':{kind:'bubble',padding:5,border:2},
 'bubble-thought':{kind:'bubble',padding:5,border:2},
 'slot-card':{kind:'slot',padding:0,border:0},
 'slot-deck':{kind:'slot',padding:0,border:0},
 'slot-discard':{kind:'slot',padding:0,border:0},
 'counter-score':{kind:'counter',minHeight:28,padding:4,border:2},
 'counter-resource':{kind:'counter',minHeight:28,padding:4,border:2},
 'counter-health':{kind:'counter',minHeight:28,padding:4,border:2},
 'decor-divider':{kind:'decor'},'decor-corner':{kind:'decor'},'decor-badge':{kind:'decor'},'decor-bar':{kind:'decor'}
});
export const THEME_COMPONENTS=Object.freeze(['ui','font','number','icon','background','dice','avatar','bubble']);
export const THEME_PREF_KEY='themeEnginePrefs';
export const PREVIEW_WIDTHS=Object.freeze([390,1280,1920,3840]);
// CSS variables for isolated preview; production adapter is stage 4+.
export function paletteVars(id){const t=THEME_PROFILES[normalizeThemeId(id)||'classic'];return Object.fromEntries(Object.entries(t.palette).map(([k,v])=>['--te-'+k.replace(/[A-Z]/g,s=>'-'+s.toLowerCase()),v]))}
