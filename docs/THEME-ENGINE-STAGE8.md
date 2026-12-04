# THEME ENGINE V2 — Stage 8 automatic assignment

2026-12-04 | main 91f50ed4c133a9a9a2428f04f7971bc2d4fba6e8

## 배정표 (등록 35종)
CLASSIC 3: Kingdomino, Splendor, Patchwork. 전통 장식/물리 구성품.
CASINO 2: No Thanks, Flip 7. 베팅/위험 선택.
RETRO 2: UNO, Skyjo. 숫자·색 구분.
CASUAL 4: Exploding Kittens, Sushi Go, LAMA, Six nimmt. 가족용.
MYSTERY 4: SEALED, Embalming Girl, 13 Clues, The Game. 추리·긴장.
MODERN 3: Project L, Azul, Qwixx. 패턴·숫자 가독성.
INDUSTRIAL 4: Flash Point, Mint Delivery, Sprawlopolis, Ticket to Ride. 운송·지도·산업. Mint Delivery는 iframe 검수 대기.
FANTASY 2: Onirim, Regicide Inferno. 꿈·판타지.
NATURE 5: Bohnanza, Point Salad, Orchard, Grove, Forage. 자연·농장.
VINTAGE 2: Maquis, Friday. 시대·모험.
AUTO 제외 4: Love Letter, Regicide, Quests Over Coffee, Agent Decker. 기존 정책 그대로.
추천 31, 기본 legacy AUTO 기준 시험 가능 30, 제외 4, iframe 대기 1. 실제 사용자 설정에 따라 시험 가능 수 감소.

## 구현/우선순위
core/theme-assignment.js: 단일 RECOMMENDED 레지스트리를 사용; 추천과 실행 가능 분리, 미등록/중복/오류/retired 처리. 설정 > 디자인 > THEME ENGINE V2에 전체 배정표와 AUTO 시험 버튼 추가. 단일 게임 시험과 AUTO 시험은 같은 별도 localStorage key의 상호 배타 모드. 기본 OFF. 기존 사용자 UI 명시 선택 및 OFF는 AUTO에서 변경하지 않고 기존 renderer 유지. 기존 durable themeEnginePrefs가 존재하면 AUTO 시험은 실행하지 않음(FINAL 전환 정책 미확정). 기존 사용자 그림/숫자/폰트 보호 유지. TTR 기본 추천 INDUSTRIAL, 사용자 VINTAGE 숫자 atlas 및 폰트는 기존 pin 유지. 기존 사용자 자산이 없는 TTR은 산업으로 통합. 게임 semantic 색/AI/rules/네트워크/게임 코드/DB 이행 변경 없음.
stage 7 migration planner는 원본 보존 정책 그대로. 실제 원자적 설정 이행/활성화는 9단계 후 FINAL. 전체 게임 화면 품질/성능, iframe, online actual connection 검증은 별도.

## 검사
기존 Node/LAB/host 회귀 및 신규 assignment test: 등록 수와 테마별 수, 전 게임 component 해석, 제외, 사용자 지정/OFF 우선, 알 수 없는 ID, TTR 자산 보존, 스위치 호환. 실제 Chromium에서 No Thanks AUTO casino, 명시 설정/OFF 우선, master OFF, DB 설정 불변 검사. CI 로그 결과 별도 기록.
