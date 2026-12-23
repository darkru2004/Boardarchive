// 옛 이름 유지용. 방 번호 중계의 원본은 sdk/src/pkg-link.js 하나뿐이다(폭발 고양이·우노·리본이 같이 씀).
import { createRelay as make, LINKS } from '../../sdk/src/pkg-link.js';
export const createRelay = win => make(win, LINKS.ek);
