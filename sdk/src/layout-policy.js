// Stage 11 review policy. Opt-in only; not wired into production HOST.
const RAW={
  "patchwork": [
    "managed",
    "workbench",
    "landscape",
    "보드·시장 분할"
  ],
  "flash-point": [
    "managed",
    "board",
    "landscape",
    "구조 지도·행동 분할"
  ],
  "azul": [
    "managed",
    "market",
    "landscape",
    "타일 공장·작업판 분할"
  ],
  "uno": [
    "managed",
    "hand",
    "portrait",
    "카드 엔진 유지"
  ],
  "ticket-to-ride": [
    "managed",
    "board",
    "landscape",
    "지도 엔진 유지; 북유럽은 세로 우선 예외"
  ],
  "splendor": [
    "managed",
    "market",
    "landscape",
    "시장·자원 분리"
  ],
  "project-l": [
    "managed",
    "workbench",
    "landscape",
    "테스트 퍼즐로만 검증"
  ],
  "six-nimmt": [
    "managed",
    "hand",
    "landscape",
    "공개·손패·좌석 분리"
  ],
  "kingdomino": [
    "managed",
    "workbench",
    "landscape",
    "왕국·시장 분리"
  ],
  "maquis": [
    "shell",
    "board",
    "landscape",
    "자체 좌표·스케일 유지"
  ],
  "mint-delivery": [
    "shell",
    "board",
    "landscape",
    "sandbox iframe 내부 유지"
  ],
  "sprawlopolis": [
    "native-option",
    "puzzle",
    "auto",
    "기존 800px 가로 전환 및 배치 좌표 유지"
  ],
  "friday": [
    "native-option",
    "battle",
    "auto",
    "카드 선택·작은 높이 대응 유지"
  ],
  "agentdecker": [
    "native-option",
    "hand",
    "auto",
    "1000×560 이상 자체 분할 유지"
  ],
  "sushigo": [
    "native-option",
    "market",
    "auto",
    "카드 선택·동시 공개 유지"
  ],
  "skyjo": [
    "native-option",
    "hand",
    "auto",
    "800px 가로 좌석별 그리드 유지"
  ],
  "thirteen-clues": [
    "native-option",
    "social",
    "auto",
    "추리 노트 및 전체화면 유지"
  ],
  "qwixx": [
    "native-option",
    "dice",
    "auto",
    "주사위·기록지 배치 유지"
  ],
  "orchard": [
    "native-option",
    "puzzle",
    "auto",
    "보드·주사위 좌표 유지"
  ],
  "grove": [
    "native-option",
    "puzzle",
    "auto",
    "보드·주사위 좌표 유지"
  ],
  "forage": [
    "native-option",
    "puzzle",
    "auto",
    "보드·주사위 좌표 유지"
  ],
  "bohnanza": [
    "native-option",
    "social",
    "auto",
    "거래·협상과 손패 순서 유지"
  ],
  "nothanks": [
    "native-portrait",
    "social",
    "portrait",
    "좌석·말풍선 우선; 원래 그리드 유지"
  ],
  "regicide-inferno": [
    "native-portrait",
    "battle",
    "portrait",
    "손패·전투 연출 및 PC 자체 배치 유지"
  ],
  "exploding-kittens": [
    "native-portrait",
    "hand",
    "portrait",
    "기존 짧은 가로 대응 및 카드 연출 유지"
  ],
  "the-game": [
    "native-portrait",
    "hand",
    "portrait",
    "공용 드래그 및 카드 캐시 유지"
  ],
  "flip7": [
    "native-portrait",
    "social",
    "portrait",
    "밀어붙이기·대사 연출 유지"
  ],
  "lama": [
    "native-portrait",
    "hand",
    "portrait",
    "PC 자체 배치 유지"
  ],
  "point-salad": [
    "native-portrait",
    "market",
    "portrait",
    "시장 카드·점수 가독성 유지"
  ],
  "sealed": [
    "native-portrait",
    "puzzle",
    "portrait",
    "단서·작업대·잠금 및 캠페인 저장 유지"
  ],
  "embalming-girl": [
    "native-portrait",
    "social",
    "portrait",
    "비밀 정보·카드 모달 및 심리전 유지"
  ],
  "onirim": [
    "native-portrait",
    "hand",
    "portrait",
    "카드 행동·확장 선택 유지"
  ]
};
export const LAYOUT_POLICY=Object.freeze(Object.fromEntries(Object.entries(RAW).map(([id,[strategy,preset,preferredOrientation,reason]])=>[id,Object.freeze({strategy,preset,preferredOrientation,reason})])));
export function getLayoutPolicy(id,{edition}={}){
 const p=Object.hasOwn(LAYOUT_POLICY,id)?LAYOUT_POLICY[id]:null;
 if(!p)return Object.freeze({strategy:'native',preset:null,preferredOrientation:'auto',reason:'unreviewed'});
 if(id==='ticket-to-ride'&&edition==='nordic-2007')return Object.freeze({...p,preferredOrientation:'portrait'});
 return p;
}
// Production gate: no automatic activation before explicit approved game IDs.
export function canUseManagedLayout(id,approvedIds=[]){
 const p=getLayoutPolicy(id);
 return (p.strategy==='managed'||p.strategy==='shell')&&Array.isArray(approvedIds)&&approvedIds.includes(id);
}
