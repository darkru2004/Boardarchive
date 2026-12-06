// Scenario configuration transcribed from user-provided The Noisy Year (2022-09-29), pp. 4–20.
// This is configuration and mechanic identifiers, not implemented scenarios. Do not expose until corresponding engine is complete.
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
    "challenge": "발톱 왕 제외"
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
    "challenge": "여우 제외"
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
    "challenge": "양 제외"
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
    "challenge": "동료 교체 금지"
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
    "challenge": "무작위 통치자"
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
    "challenge": "7번 방문 안에 6개 배송"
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
    "challenge": "우호 통치자 모두 다음 방문부터 합류"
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
    "challenge": "초기 우호 통치자 없음"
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
    "challenge": "현재 통치자 문양을 음수 처리"
  },
  {
    "id": "winter-2",
    "name": "토끼와 거북이",
    "allies": "choose-four",
    "rulers": "choose-with-QF-at-0-JE-at-7",
    "rule": "ascending-rabbit-first",
    "challenge": "동료 교체 금지"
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
    "challenge": "동료 교체 금지"
  },
  {
    "id": "winter-4",
    "name": "그룹 채팅",
    "allies": "visit-roster",
    "rulers": "balanced",
    "rule": "use-entire-roster",
    "limit": 4,
    "challengeLimit": 3,
    "challenge": "방문당 최대 3명"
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
    "challenge": "능력당 거래 1회"
  },
  {
    "id": "spring-2",
    "name": "사진첩",
    "allies": "LF-and-one-CEL",
    "rulers": "balanced",
    "rule": "photo-all-ranks",
    "challenge": "오리 능력은 반드시 사진 촬영"
  },
  {
    "id": "spring-3",
    "name": "숲속 여우",
    "allies": "fox-den",
    "rulers": "balanced",
    "rule": "fox-repeat-den",
    "limit": 4,
    "challenge": "초기 굴 비어 있음"
  },
  {
    "id": "spring-4",
    "name": "노스우드를 위하여",
    "allies": "choose-one-per-suit",
    "rulers": "choose-two-per-suit",
    "rule": "character-response",
    "hand": 6,
    "challengeRulers": "balanced-exclude-QC",
    "challenge": "코끼리 제외 및 무작위 통치자"
  }
];
export const scenarioById=id=>SCENARIOS.find(s=>s.id===id);
