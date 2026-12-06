import {CARDS,TYPES} from "./tiny-towns-data.mjs";
export const ART_GROUPS=Object.freeze([
 {id:"building-art",label:"건물·기념물 일러스트",w:800,h:800,max:70,hint:"카드 ID 순서 고정, 글자·숫자·프레임 없음"},
 {id:"frame",label:"건물 카드 프레임",w:1000,h:1400,max:8,hint:"주택·식량·회색·주황·초록·노랑·검정·기념물 순서"},
 {id:"resource",label:"자원 원목 큐브",w:256,h:256,max:5,hint:"목재·밀·벽돌·유리·돌 순서"},
 {id:"building-token",label:"건물 원목 미플",w:512,h:512,max:8,hint:"주택·식량·회색·주황·초록·노랑·검정·기념물 순서"},
 {id:"bg",label:"게임 배경",w:1280,h:1280,max:1,hint:"격자와 문자 없이 질감만"},
 {id:"cover",label:"대문",w:1280,h:720,max:1,hint:"16:9"}
]);
export const CARD_ART_SLOTS=Object.freeze(Object.fromEntries(CARDS.map((c,i)=>[c.id,i+1])));
export const TYPE_ART_SLOTS=Object.freeze(Object.fromEntries([...TYPES,"monument"].map((t,i)=>[t,i+1])));
