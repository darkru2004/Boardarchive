// 옛 이름 유지용. iframe 대행(카메라·클립보드·공유·중계)의 원본은 sdk/src/pkg-link.js 하나뿐이다.
import { attachBridge as attach, scanQr as scan, LINKS } from '../../sdk/src/pkg-link.js';
export const scanQr = doc => scan(doc, LINKS.ek);
export const attachBridge = (frame, doc, opts) => attach(frame, doc, LINKS.ek, opts);
