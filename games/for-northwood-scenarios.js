// Official scenario configuration, paraphrased from user-provided 2022-09-29 challenge booklet and FAQ. No original art.
export const SCENARIOS = [
  {
    "id": "summer-1",
    "name": "속사포 토론",
    "allies": [
      "KC",
      "KF",
      "KE",
      "KL"
    ],
    "challengeAllies": [
      "KF",
      "KE",
      "KL"
    ],
    "rulers": "balanced",
    "hand": 10,
    "rule": "match-rank-response",
    "challenge": "발톱 왕 제외",
    "summary": "손패 10장으로 시작. 응답과 같은 값의 모든 손패를 응답과 같은 더미로 보낸다."
  },
  {
    "id": "summer-2",
    "name": "시의 무술",
    "allies": [
      "KF",
      "LC",
      "BE"
    ],
    "challengeAllies": [
      "KF",
      "LC"
    ],
    "rulers": "balanced",
    "rule": "panda-tiger",
    "challenge": "여우 제외",
    "summary": "호랑이는 두 장을 버리고 값 차이만큼 뽑는다. 판다는 합이 9인 두 장을 함께 버리거나 득점한다."
  },
  {
    "id": "summer-3",
    "name": "공중제비",
    "allies": [
      "LF",
      "LE",
      "LL"
    ],
    "challengeAllies": [
      "LF",
      "LE"
    ],
    "rulers": "queens-kings",
    "rule": "reverse-rank",
    "challenge": "양 제외",
    "summary": "매 발언 전에 방향을 전환할 수 있다. 위쪽 화살표일 때 같은 문양의 낮은 값이 이긴다. 트럼프 규칙은 유지."
  },
  {
    "id": "summer-4",
    "name": "즉흥 코미디",
    "allies": [
      "QL",
      "LL",
      "BL"
    ],
    "rulers": {
      "C": 3,
      "F": 3,
      "E": 2,
      "L": 0
    },
    "rule": "copy-neutral-friendly",
    "challenge": "동료 교체 금지",
    "summary": "양은 중립 통치자, 카멜레온은 영지에 남아 있는 우호 통치자의 능력을 복사한다."
  },
  {
    "id": "fall-1",
    "name": "쇼핑 대작전",
    "allies": [
      "QC",
      "QF",
      "QE",
      "QL"
    ],
    "rulers": "choose-jacks-kings-order",
    "challengeRulers": "balanced",
    "rule": "all-exhausted",
    "challenge": "무작위 통치자",
    "summary": "방문 종료 시 네 동료 또는 대체 통치자가 전부 소진되어야 성공한다."
  },
  {
    "id": "fall-2",
    "name": "당일 배송",
    "allies": "rotating-nonleaves",
    "rulers": "KL-repeated",
    "rule": "delivery",
    "goal": 5,
    "visits": 8,
    "challengeGoal": 6,
    "challengeVisits": 7,
    "challenge": "7번 방문 안에 6개 배송",
    "summary": "황새와 최대 8번 대화. 목표 트릭과 마지막 응답 값이 모두 영지 번호와 같아야 배송 성공. 방문마다 왼쪽 동료 두 명 교체. 5개 배송이 목표."
  },
  {
    "id": "fall-3",
    "name": "줄다리기",
    "allies": [
      "KC",
      "PC",
      "KF",
      "PF"
    ],
    "rulers": "remaining-CF",
    "rule": "permanent-allies-balance",
    "challenge": "우호 통치자 모두 다음 방문부터 합류",
    "summary": "능력을 안 쓴 동료는 제거. 우호 통치자는 영구 동료로 합류 가능. 종료 시 발톱과 꽃 동료 수가 같아야 한다."
  },
  {
    "id": "fall-4",
    "name": "야생 동물 발견",
    "allies": [
      "PC",
      "PF",
      "PE",
      "PL"
    ],
    "rulers": "queens-kings",
    "initialWild": [
      "JC",
      "JF",
      "JE",
      "JL"
    ],
    "initialFriendly": [
      "LC",
      "LF"
    ],
    "rule": "wild-capture",
    "challenge": "초기 우호 통치자 없음",
    "summary": "잭 4장은 현재 트럼프와 같은 0값 야생 카드. 성공한 통치자도 야생 카드가 된다. 동료 능력 대신 버림·득점 맨 위 야생 카드 포획 가능."
  },
  {
    "id": "winter-1",
    "name": "페인트볼",
    "allies": [
      "JC",
      "JF",
      "JE",
      "JL"
    ],
    "rulers": "queens-kings",
    "rule": "negative-eyes",
    "challenge": "현재 통치자 문양을 음수 처리",
    "summary": "득점 더미의 눈 문양 카드는 -1점. 나머지는 +1점."
  },
  {
    "id": "winter-2",
    "name": "토끼와 거북이",
    "allies": "choose-four",
    "rulers": "choose-with-QF-at-0-JE-at-7",
    "rule": "ascending-rabbit-first",
    "challenge": "동료 교체 금지",
    "summary": "영지 0~7 순으로 완수. 토끼와 거북이가 모두 우호적이어야 하고 토끼가 먼저 우호적이어야 한다."
  },
  {
    "id": "winter-3",
    "name": "보급망",
    "allies": [
      "JE",
      "KE",
      "PE",
      "LE"
    ],
    "rulers": "balanced",
    "rule": "storage-next-hand",
    "challenge": "동료 교체 금지",
    "summary": "동료 능력으로 버리는 카드는 보급 창고에 보관. 다음 방문의 손패는 그 창고 전체."
  },
  {
    "id": "winter-4",
    "name": "그룹 채팅",
    "allies": "visit-roster",
    "rulers": "balanced",
    "rule": "use-entire-roster",
    "limit": 4,
    "challengeLimit": 3,
    "challenge": "방문당 최대 3명",
    "summary": "방문마다 대기 동료 중 최대 네 명 선택. 선택한 동료는 방문 뒤 제거. 우호 통치자는 대기 목록에 추가. 마지막 방문 시작 시 대기 목록이 비어야 한다."
  },
  {
    "id": "spring-1",
    "name": "시장 축제",
    "allies": [
      "BC",
      "BF",
      "BE",
      "BL"
    ],
    "rulers": "dialogue-balanced",
    "rule": "market-trade",
    "limit": 3,
    "challengeLimit": 1,
    "challenge": "능력당 거래 1회",
    "summary": "가판대 카드의 문양이 트럼프. 실패한 가판대는 덱으로 반환. 성공한 가판대와 같은 문양 또는 값으로 능력당 최대 세 번 거래."
  },
  {
    "id": "spring-2",
    "name": "사진첩",
    "allies": "LF-and-one-CEL",
    "rulers": "balanced",
    "rule": "photo-all-ranks",
    "challenge": "오리 능력은 반드시 사진 촬영",
    "summary": "오리의 능력으로 버릴 카드를 사진으로 보관 가능. 종료 시 값 1~8 사진을 정확히 한 장씩 보유해야 한다."
  },
  {
    "id": "spring-3",
    "name": "숲속 여우",
    "allies": "fox-den",
    "rulers": "balanced",
    "rule": "fox-repeat-den",
    "limit": 4,
    "challenge": "초기 굴 비어 있음",
    "summary": "여우 능력은 소진되지 않아 매 발언 전 사용 가능. 그 효과로 뽑을 때 굴에서 가져오거나 버릴 때 굴에 보관 가능. 굴과 임시 동료 합계 최대 4."
  },
  {
    "id": "spring-4",
    "name": "노스우드를 위하여",
    "allies": "choose-one-per-suit",
    "rulers": "choose-two-per-suit",
    "rule": "character-response",
    "hand": 6,
    "challengeRulers": "balanced-exclude-QC",
    "challenge": "코끼리 제외 및 무작위 통치자",
    "summary": "대화 카드 6장과 동료 4장을 손패로 시작. 동료는 고유 문양의 0값 카드이며, 응답으로 사용하면 능력이 반드시 발동한다."
  }
];
export const scenarioById=id=>SCENARIOS.find(s=>s.id===id);
