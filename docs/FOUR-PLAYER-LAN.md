# 공용 4인 LAN (검증 브랜치)
- 인간 최대 4명(방장+손님 3), AI는 기존 게임 인원 한도에서 채운다.
- 같은 6자리 방 번호 + 서로 다른 손님 번호(1~3). 슬롯마다 별도 WebRTC 연결과 릴레이 네임스페이스. 1번은 구형 1:1 시그널링 유지.
- 14종 검수 후 13종 다인 게임 시험 opt-in: games/index.json net.multiGuests=3. 기존 meta.net.guests=1은 레거시 호환 유지. 패치워크는 2인 유지. 수정/검증 내역은 FOUR-PLAYER-AUDIT.md 참조.
- 게임별로 3명 손님 자리, 개인정보 투영, 동시 선택, 연결 끊김 시 AI 인계, 종료를 테스트한 뒤 multiGuests를 올린다.
- 주의: 같은 손님 번호를 두 기기에 배정하지 않는다. 방장은 모두 연결 후 시작. 구형 리본은 슬롯 1만 가능하며 대기 제한으로 다인 로비 미검증.
- 외부망, STUN/TURN, 재접속, 호스트 이전은 별도 작업. 공개 릴레이와 기존 방 번호 보안 수준은 그대로다.
- 테스트: node --experimental-default-type=module tests/four-player-lan.test.mjs 및 기존 tests/netplay.test.mjs. 실기기 4대 테스트 후 배포. 배포 전 node tools/build.mjs 실행.
