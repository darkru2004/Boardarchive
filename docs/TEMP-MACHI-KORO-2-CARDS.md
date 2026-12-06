# 미니빌 2 — 카드 조사 임시 데이터
- 작성일: 2026-12-06
- 상태: TEMP / 조사 인수인계 / 완성 엔진 데이터 아님
- **프로젝트 종료(완료 또는 중단) 시 이 MD와 임시 조사 자료는 폐기한다.** 완료 시 검증된 실행용 카드 데이터만 게임 코드에 남기고, 런타임이 이 문서를 읽도록 구현하지 않는다. 중단 시에도 임시 문서를 삭제한다. Git의 일반 삭제는 과거 커밋까지 지우는 것이 아님에 유의한다.
- 범위: Machi Koro 2 본판 + 공식 Landmarks Promo Pack. 미니빌 1 및 그 확장은 제외.
- 공식 영문명 기준. 한글명은 필요 시 추후 확정. 아래 조사 행 번호는 에셋 ID가 아니다.
- 원본 사진은 출처 링크만 기록하며, 이미지 파일 확보 또는 재배포 허락을 의미하지 않는다. 공개 배포용 아트는 별도로 권리를 확인한다.

## 1. 수량 대조
| 구분 | 고유 종류 | 실물 수량 |
|---|---:|---:|
| 시설 5장씩 | 13 | 65 |
| 시설 3장씩 | 7 | 21 |
| 본판 랜드마크 | 20 | 20 |
| 본판 합계 | 40 | 106 |
| 프로모 랜드마크 | 3 | 3 |
| 전체 | 43 | 109 |

## 2. 시설 데이터
색상: 청=누구의 턴이든, 녹=내 턴, 적=상대 턴, 보라=내 턴. 비용과 수입은 코인 단위. 효과는 원문 복제가 아닌 엔진 구현용 요약. 콤보 기준은 해당 아이콘의 보유 시설 수. ?는 추가 판독 필요.

| 영문명 | 수량 | 색 | 발동 합 | 비용 | 효과 요약 |
|---|---:|---|---|---:|---|
| Sushi Bar | 5 | 적 | 1 | 2 | 턴 플레이어에게서 3 |
| Wheat Field | 5 | 청 | 1,2 | 1 | 은행 +1 |
| Vineyard | 5 | 청 | 2 | 1 | 은행 +2 |
| Bakery | 5 | 녹 | 2,3 | 1 | 은행 +2 |
| Cafe | 5 | 적 | 3 | 1 | 턴 플레이어에게서 2 |
| Flower Garden | 5 | 청 | 4 | 2 | 은행 +2 |
| Convenience Store | 5 | 녹 | 4 | 1 | 은행 +3 |
| Forest | 5 | 청 | 5 | 3 | 은행 +2 |
| Flower Shop | 3 | 녹 | 6 | 1 | 은행 +3 × 꽃 아이콘 시설 수 |
| Business Center | 3 | 보라 | 6 | 3 | 내 시설 1개와 상대 시설 1개 교환; 세부 제한 규칙서 대조 |
| Corn Field | 5 | 청 | 7 | 2 | 은행 +3 |
| Stadium | 3 | 보라 | 7 | 3 | 각 상대에게서 3 |
| Hamburger Stand | 5 | 적 | 8 | 1 | 턴 플레이어에게서 2 |
| Furniture Factory | 3 | 녹 | 8 | 4 | 은행 +4 × 톱니 아이콘 시설 수 |
| Shopping District | 3 | 보라 | 8,9 | 3 | 10 초과 보유한 각 상대에게서 보유액의 절반(버림) |
| Winery | 3 | 녹 | 9 | 3 | 은행 +3 × 과일 아이콘 시설 수 |
| Family Restaurant | 5 | 적 | 9,10 | 2 | 턴 플레이어에게서 2 |
| Apple Orchard | 5 | 청 | 10 | ? | 과일 아이콘; 비용 및 수입 재판독 |
| Food Warehouse | 3 | 녹 | 10,11 | 2 | 은행 +2 × 컵 아이콘 시설 수 |
| Mine | 5 | 청 | 11,12 | 4 | 은행 +6 |

출처: 수량 [S1], 사진 [S2]. Vineyard와 Wheat Field는 사진 가장자리 및 자료 대조로 기록했으므로 원문 카드 재검증 권장. 모든 아이콘 매핑과 보라 카드 보유 제한 및 교환 예외는 별도 검증.

## 3. 본판 랜드마크 20종
각 1장. 비용 표기는 보유 랜드마크 0/1/2개 순서. 즉시=건설 시, 지속=조건 충족 시. ?는 확인되지 않은 항목이며 추정 구현 금지. 아래는 사진에서 읽을 수 있는 일부 값만 기록.

| 영문명 | 비용 | 범위/효과 요약 |
|---|---|---|
| Airport | 12/16/22 | 지속·전체: 자기 턴에 건설하지 않으면 은행 +5 |
| Amusement Park | 12/16/22 | 지속·전체: 두 주사위 눈이 같으면 추가 턴 |
| Charterhouse | 12/16/22 | 지속·전체: 두 주사위 사용 후 수입이 없으면 은행 +3 (세부 타이밍 재확인) |
| Exhibit Hall | 12/16/22 | 즉시·건설자: 상대 랜드마크 수에 따른 징수로 보임; 원문 재대조 |
| Farmers Market | 10/14/22 | 지속·전체: 해당 농업 아이콘 시설 발동 수입 +1; 아이콘 재대조 |
| Forge | 12/16/22 | 지속·전체: 톱니 아이콘 시설 발동 수입 +1 |
| French Restaurant | ? | 재판독 |
| Launch Pad | 45/38/25 | 즉시·건설자: 승리 |
| Loan Office | 10 | 본인만 랜드마크가 0개일 때 건설 가능; 건설자 랜드마크 비용 -2 |
| Moving Company | ? | 시설 이전 효과; 상세 재판독 |
| Museum | ? | 재판독 |
| Observatory | ? | 재판독 |
| Park | ? | 재판독 |
| Publisher | 10/14/22 | 즉시·건설자: 상대 보유 해당 아이콘 시설당 1 징수; 아이콘 재확인 |
| Radio Tower | 12/16/22 | 즉시·건설자: 추가 턴 |
| Soda Bottling Plant | 12/16/22 | 지속·전체: 해당 아이콘 시설 발동 수입 +1; 아이콘 재대조 |
| Shopping Mall | ? | 재판독 |
| Tech Startup | 10/14/22 | 지속·전체: 자기 턴 주사위 합 12이면 은행 +8 |
| Temple | ? | 재판독 |
| TV Station | 12/16/22 | 즉시·건설자: 각 상대의 해당 아이콘 시설당 1 징수; 아이콘 재확인 |

출처 [S1], [S2], [S3]. 이전 대화의 eBay 사진 링크 [S4]는 이번 작업에서 재접속 검증하지 않았다.

## 4. 공식 프로모 3종
각 1장. 본판 랜드마크 덱에 섞어 사용한다. 적용 여부는 게임 시작 시 선택하는 방식 권장. 효과는 출판사 페이지 [S5] 기준 요약.
| 영문명 | 비용 | 범위/효과 |
|---|---|---|
| City Hall | 10/14/22 | 지속·전체: 주사위 1개를 굴리고 수입이 없으면 은행 +2로 읽히는 사진과 출판사 웹 설명(주사위 결과 1) 사이 문구 불일치. 반드시 판본/공식 해석 확인 후 구현. |
| Renovation Company | ? | 지속·전체: 자기 턴 6이면 컵 아이콘 보유 시설당 은행 +1 |
| Private Club | ? | 즉시·건설자: 랜드마크 2개 보유한 각 상대에게서 5 |

## 5. 자료 링크
- [S1] 전체 카드 이름 및 수량: https://boardgames.stackexchange.com/questions/57642/is-there-a-list-of-cards-for-machi-koro-2
- [S2] 저수치·고수치 시설 및 랜드마크 카드 실물 사진 (프로모 일부 포함): https://whatsericplaying.com/2022/02/28/machi-koro-2/
  - https://whatsericplaying.com/wp-content/uploads/2022/02/low-establishments-1.jpg
  - https://whatsericplaying.com/wp-content/uploads/2022/02/low-establishments-2.jpg
  - https://whatsericplaying.com/wp-content/uploads/2022/02/low-establishments-3.jpg
  - https://whatsericplaying.com/wp-content/uploads/2022/02/low-establishments-4.jpg
  - https://whatsericplaying.com/wp-content/uploads/2022/02/high-establishments-1.jpg
  - https://whatsericplaying.com/wp-content/uploads/2022/02/high-establishments-2.jpg
  - https://whatsericplaying.com/wp-content/uploads/2022/02/high-establishments-3.jpg
  - https://whatsericplaying.com/wp-content/uploads/2022/02/high-establishments-4.jpg
  - https://whatsericplaying.com/wp-content/uploads/2022/02/landmarks-1.jpg
  - https://whatsericplaying.com/wp-content/uploads/2022/02/landmarks-2.jpg
- [S3] 본판 랜드마크 20장 모음 사진: https://www.meeplemountain.com/reviews/machi-koro-2-game-review/
  - https://b1803394.assetcdn.net/2.0/1803394/wp-content/uploads/2021/10/mk2-landmarks-1024x670.jpg
- [S4] 이전 수집 실물 사진 출처 (재확인 필요): https://www.ebay.com/itm/266317611312
- [S5] 공식 프로모: https://pandasaurusgames.com/products/machi-kork-2-landmarks-promo
- [S6] 규칙서 PDF 링크: https://fgbradleys.com/wp-content/uploads/Machi-Koro-2-Rulebook.pdf
- [S7] 공식 판매처 구성품: https://pandasaurusdirect.com/products/machi-koro-2

## 6. 착수 전 남은 확인 및 폐기
- 카드 명칭과 수량 43종은 기록 완료. 전체 카드 수치 및 효과는 아직 확정하지 않았다.
- Apple Orchard의 비용/수입, 랜드마크의 미판독 비용/효과/범위/아이콘, 프로모의 미판독 비용과 City Hall 문구 차이를 해결한다.
- 사진 참조 링크와 독립 사용 가능한 아트 파일은 구별한다.
- 공식 규칙 및 카드 원문을 대조한 뒤 구현용 데이터에 반영한다. 불명확한 효과를 임의로 채우지 않는다.
- 프로젝트 종료 시 검증된 실행 데이터만 보존하며 이 TEMP MD는 삭제 커밋으로 폐기한다. 기존 게임 코드, AI, 프로토콜, 공용 에셋은 이 문서 작성으로 변경하지 않는다.
