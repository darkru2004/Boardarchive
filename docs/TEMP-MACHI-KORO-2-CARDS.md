# 미니빌 2 — 카드 조사 임시 데이터
- 작성일: 2026-12-06
- 상태: TEMP / 43종 카드 비용·효과 사진 대조 완료 / 구현 전용 조사표 (게임 구현 및 시험은 미실시)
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
색상: 청=누구의 턴이든, 녹=내 턴, 적=상대 턴, 보라=내 턴. 비용과 수입은 코인 단위. 효과는 원문 복제가 아닌 엔진 구현용 요약. 콤보 기준은 해당 아이콘의 보유 시설 수.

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
| Business Center | 3 | 보라 | 6 | 3 | 선택적으로 내 시설 1개와 상대 시설 1개 교환; Business Center 자신도 교환 가능 |
| Corn Field | 5 | 청 | 7 | 2 | 은행 +3 |
| Stadium | 3 | 보라 | 7 | 3 | 각 상대에게서 3 |
| Hamburger Stand | 5 | 적 | 8 | 1 | 턴 플레이어에게서 2 |
| Furniture Factory | 3 | 녹 | 8 | 4 | 은행 +4 × 톱니 아이콘 시설 수 |
| Shopping District | 3 | 보라 | 8,9 | 3 | 10 초과 보유한 각 상대에게서 보유액의 절반(버림) |
| Winery | 3 | 녹 | 9 | 3 | 은행 +3 × 과일 아이콘 시설 수 |
| Family Restaurant | 5 | 적 | 9,10 | 2 | 턴 플레이어에게서 2 |
| Apple Orchard | 5 | 청 | 10 | 1 | 은행 +3 |
| Food Warehouse | 3 | 녹 | 10,11 | 2 | 은행 +2 × 컵 아이콘 시설 수 |
| Mine | 5 | 청 | 11,12 | 4 | 은행 +6 |

출처: 수량 [S1], 사진 [S2], 규칙서 [S6], Apple Orchard 실물 [S8]. 아이콘: 밀= Wheat Field/Corn Field; 과일=Vineyard/Apple Orchard; 꽃=Flower Garden; 톱니=Forest/Mine; 빵=Bakery/Convenience Store; 컵=Sushi Bar/Cafe/Hamburger Stand/Family Restaurant; 기둥=Business Center/Stadium/Shopping District. 콤보 시설 4종은 COMBO 표시이며 기본 생산 아이콘으로 중복 집계하지 않는다.

## 3. 본판 랜드마크 20종
각 1장. 비용 표기는 보유 랜드마크 0/1/2개 순서. 즉시=건설 시, 지속=조건 충족 시. 실물 카드 20장 사진 및 공식 규칙서 대조.

| 영문명 | 비용 | 범위/효과 요약 |
|---|---|---|
| Airport | 12/16/22 | 지속·전체: 자기 턴에 건설하지 않으면 은행 +5 |
| Amusement Park | 12/16/22 | 지속·전체: 두 주사위 눈이 같으면 추가 턴 |
| Charterhouse | 12/16/22 | 지속·전체: 두 주사위 사용 후 수입이 없으면 은행 +3 (다른 지속 랜드마크 수입까지 처리한 뒤 수입 여부 판단) |
| Exhibit Hall | 12/16/22 | 즉시·건설자: 코인 10개 초과인 상대마다 보유 코인의 절반(버림)을 징수 |
| Farmers Market | 10/14/22 | 지속·전체: 밀 아이콘 시설 발동 시 카드당 수입 +1 |
| Forge | 12/16/22 | 지속·전체: 톱니 아이콘 시설 발동 수입 +1 |
| French Restaurant | 10/14/22 | 즉시·건설자: 각 상대에게서 2 |
| Launch Pad | 45/38/25 | 즉시·건설자: 승리 |
| Loan Office | 10 | 본인만 랜드마크가 0개일 때 건설 가능; 건설자 랜드마크 비용 -2 |
| Moving Company | 10/14/22 | 지속·전체: 자기 턴 더블이면 자신의 시설 1장을 오른쪽 플레이어에게 줌; 강제이며 모든 발동 효과 처리 후 이전 |
| Museum | 12/16/22 | 즉시·건설자: 상대마다 그 상대의 랜드마크 1개당 3 징수 |
| Observatory | 10/14/22 | 지속·전체: Launch Pad 건설 비용 5 할인 |
| Park | 12/16/22 | 즉시·건설자: 전원 보유 코인을 균등 재분배, 나머지 부족분은 은행이 보충(각자 ceil(총액/인원)) |
| Publisher | 10/14/22 | 즉시·건설자: 상대마다 해당 상대의 빵 아이콘 시설당 1 징수 |
| Radio Tower | 12/16/22 | 즉시·건설자: 추가 턴 |
| Soda Bottling Plant | 12/16/22 | 지속·전체: 컵 아이콘 시설 발동 시 카드당 수입 +1 |
| Shopping Mall | 10/14/22 | 지속·전체: 빵 아이콘 시설 발동 시 카드당 수입 +1 |
| Tech Startup | 10/14/22 | 지속·전체: 자기 턴 주사위 합 12이면 은행 +8 |
| Temple | 12/16/22 | 지속·전체: 자기 턴 더블이면 각 상대에게서 2 |
| TV Station | 12/16/22 | 즉시·건설자: 각 상대의 컵 아이콘 시설당 1 징수 |

출처 [S1], [S2], [S3], [S4] 실물 20장 전체 사진, [S9] Park 확대 사진, [S6] 공식 규칙서 8쪽.

## 4. 공식 프로모 3종
각 1장. 본판 랜드마크 덱에 섞어 사용한다. 적용 여부는 게임 시작 시 선택하는 방식 권장. 효과 및 비용은 실물 사진 [S10]과 공식 디지털판 공지 [S11] 및 BGG 판매 페이지 [S12] 대조.
| 영문명 | 비용 | 범위/효과 |
|---|---|---|
| City Hall | 10/14/22 | 지속·전체: 주사위 1개를 굴린 자기 턴에 수입이 없으면 은행 +2. 실물 카드, BGG 및 공식 디지털판 2025-11-05 공지가 일치. 출판사 상품 설명의 결과 1 문구는 이들과 불일치하므로 카드 인쇄 규칙 채택. |
| Renovation Company | 10/14/22 | 지속·전체: 자기 턴 6이면 컵 아이콘 보유 시설당 은행 +1 |
| Private Club | 12/16/22 | 즉시·건설자: 랜드마크 2개 보유한 각 상대에게서 5 |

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
- [S4] 실물 랜드마크 20종 판매 사진(이번 직접 판독): https://www.ebay.com/itm/266317611312
  - https://i.ebayimg.com/images/g/zFkAAOSwNdpkngMW/s-l1600.webp
  - https://i.ebayimg.com/images/g/VTYAAOSwBF1kngMX/s-l1600.webp
  - https://i.ebayimg.com/images/g/3DwAAOSwHTxkngMY/s-l1600.webp
- [S5] 공식 프로모: https://pandasaurusgames.com/products/machi-kork-2-landmarks-promo
- [S6] 규칙서 PDF 링크: https://latuiledejeu.com/regles/machi-koro-2.pdf
- [S7] 공식 판매처 구성품: https://pandasaurusdirect.com/products/machi-koro-2

- [S8] Apple Orchard 비용 1, 수입 3 실물 이미지: https://cdn.shoplightspeed.com/shops/636231/files/35881595/1652x1652x2/pandasaurus-machi-koro-2.jpg
- [S9] Park 비용 및 재분배 효과 확대: https://ustudio.shop/cdn/shop/products/Machi-Koro-2-Cards-1-Dice-Game.jpg?v=1639664031&width=1080
- [S10] 프로모 실물: https://i.ebayimg.com/images/g/O6AAAOSwyolkLzkn/s-l1200.jpg ; https://pandasaurusgames.com/cdn/shop/files/MachiKoro2landmarkspromo.png?v=1747518039
- [S11] 공식 디지털판 2025-11-05 업데이트 공지 기록: https://steamdb.info/patchnotes/20460548/
- [S12] BGG 프로모 설명: https://boardgamegeekstore.com/products/machi-koro-2-landmarks-promo-pack

## 6. 엔진 적용 및 폐기
- 본판 시설 20/20, 랜드마크 20/20, 프로모 3/3: 이름·수량·비용·발동 조건·효과를 기록. 미판독 비용 및 효과 빈칸 없음.
- 공식 규칙서: 초기 5코인, 시설만 구매하는 3라운드; 각 시장은 고유 종류 5개 유지(덱 소진 예외). 매 턴 1~2개 주사위 선택. 적→청/녹→보라→지속 랜드마크 처리. 건설 시작 시 0코인이면 +1. 한 턴에 최대 1건설. 적색 대금은 반시계 순서, 잔액까지만 지급. 같은 카드 여러 장 모두 발동. 3번째 랜드마크 건설 또는 Launch Pad 건설 즉시 승리. Radio Tower와 Amusement Park가 같은 턴에 발동해도 추가 턴 1회만.
- 카드 데이터 표의 판독은 완료했으나 구현 시 카드 간 상호작용과 예외 처리는 공식 규칙서에 따라 검증할 것. City Hall은 원본 인쇄 카드와 공식 디지털판의 일치 문구를 기준으로 한다.
- 사진 참조 링크와 독립 사용 가능한 아트 파일은 구별한다.
- 공식 규칙 및 카드 원문을 대조한 뒤 구현용 데이터에 반영한다. 불명확한 효과를 임의로 채우지 않는다.
- 프로젝트 종료 시 검증된 실행 데이터만 보존하며 이 TEMP MD는 삭제 커밋으로 폐기한다. 기존 게임 코드, AI, 프로토콜, 공용 에셋은 이 문서 작성으로 변경하지 않는다.
