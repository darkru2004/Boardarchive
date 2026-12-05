# DRAFTOSAURUS 아트 주문서 V2 — 재사용 우선
게임 ID: draftosaurus. 기존 docs/draftosaurus-art-manifest.json의 17개 ID와 규격 유지. 이 문서는 소스 조사/제작 지시이며, 이미지 다운로드·가공·등록은 아직 하지 않았다.
## 원칙
공용 보유 에셋 → 사용 허가가 확인된 공식 에셋 → CC0/퍼블릭 도메인 또는 호환 라이선스 에셋 → 가공·코드 합성 → 부족한 경우 신규 생성. 공개된 상품 사진과 룰북은 자동 재배포 허가가 아니다. 출처 URL, 저작자, 라이선스, 확인 날짜, 변경 사항을 기록한다. 외부 핫링크에 의존하지 않는다. 공식 자료는 https://www.ankama-shop.com/en/games-goodies/1997-draftosaurus.html 및 https://www.ankama-shop.com/en/all-boardgames/2891-draftosaurus-marina-expansion-french-version.html 에서 참조 가능하나 게임 재배포 허가는 미확인.
## PART 1/2 — 기존 SVG 가공 후보 8종
모두 512×512 투명 PNG, 동일한 방향·크기·원목 미플 재질·얇은 두께·조명. 실루엣 단순화/라운딩/색상 적용, 문자/받침대/외부 그림자 금지. 색은 현 코드 팔레트 기준이며 실물 색상과의 일치 재검토 가능. 후보 파일의 라이선스 표시는 CC0 또는 PD, 최종 파일 추출 후 품질 및 권리 재검수.
- trex 빨강 https://commons.wikimedia.org/wiki/File:Tyrannosaurus_silhouette.svg
- stegosaurus 파랑 https://commons.wikimedia.org/wiki/File:Stegosaurus_silhouette.svg
- triceratops 노랑 https://commons.wikimedia.org/wiki/File:Triceratops_Scale_V1.svg (한 개체만 추출, 크기 비교 및 인물 제거)
- parasaurolophus 초록 https://commons.wikimedia.org/wiki/File:Parasaurolophus_silhouette.svg
- spinosaurus 주황 https://commons.wikimedia.org/wiki/File:Spinosil.svg
- diplodocus 분홍 https://commons.wikimedia.org/wiki/File:Diplosil.svg
- plesiosaur 갈색 https://commons.wikimedia.org/wiki/File:Size_-_Plesiosaurus.svg (개체만 추출)
- pterodactyl 청록 https://freesvg.org/cute-pterodactyl-silhouette (CC0 표시; 최종 원본 확인)
## PART 3 — 본판 2종
board-summer, board-winter: 각 1200×1200. 수직 정탑뷰, 중앙 세로 강, 좌우 각각 3개 우리 영역 여백. 기존 코드 grid 배치 및 숲/초원 정의 준수. 여름은 풍부한 녹색, 겨울은 눈·침엽수와 옅은 녹색. 게임 슬롯/테두리/문자/점수/피라미드/사랑의 다리 등은 코드. 여름과 겨울 동일 구도, 겨울은 여름 베이스의 계절 변형 우선. Kenney Nature Kit (https://kenney.nl/assets/nature-kit) CC0 재료 합성 우선, 부족하면 신규 그림.
## PART 4 — 마리나 2종
marina-fork 1200×500: 가로 수로, 상단 짧은 분기와 하단 긴 분기. marina-straight 1200×260: 가로 직선 수로. 담수·강변 풍경, 얕은 물, 부드러운 수채/보드게임 질감. 공룡 조건·점수·다리·슬롯·연결선은 코드. 동일 색감 및 수직 탑뷰. 재사용 합성 우선.
## PART 5 — 에어리얼 2종
aerial-a, aerial-b 각 1200×540. 3단 산악 풍경, 기본 및 분기형 산악 배경. 둥지, 알, 이동선, 보너스, 종별 조건 및 슬롯은 코드. 지형은 같은 소스 재사용 우선. 탑뷰 구도 및 밝기 통일.
## PART 6 — 배경/대문/로고
bg 1280×1280: 기존 공용 녹색 펠트 우선. 대체 CC0 텍스처 https://ambientcg.com/view?id=Fabric034 (회색 펠트, 녹색으로 색보정). cover 1000×1400: 재사용 허가된 커버가 있으면 우선, 없으면 독자적인 가족용 공룡원 일러스트, 상단 DRAFTOSAURUS, 제작사/수상 마크 금지. logo 1536×512: 코드/SVG 문자 조합으로 제작, 투명 배경, 공식 로고 복제 금지.
## 계획
17종 중 온라인 소스 가공 후보 9종, 코드 1종, 신규 생성 최대 7종(지도 합성 및 계절 변형으로 추가 축소 가능). 실물 확장 5종 종 배정은 미확정이므로 조건 심볼은 그림에 넣지 않는다. 공용 주사위/숫자/FX/SFX 재활용, 게임 실행에 신규 아트 필수 아님. 최종 가공물 검수, 라이선스 기록, JSON 패키징과 main 등록은 후속 작업.
