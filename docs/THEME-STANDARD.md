# 테마·UI·레이아웃 통합 표준

현행 V4 및 게임별 화면 규격 우선. 구형 V2/V3는 아래 고정 기록으로만 참조한다. 최신 코드 및 실제 검증 범위를 확인한다.

## 게임별 UI 필수 설계 원칙 (2026-12-07, 사용자 확정)
- 역할 매핑 정비는 UI 개편과 별도 작업이다. 기존 native 역할 우선, 누락만 `src/theme-master-roles.js`의 게임별 명시적 selector로 보완한다. V4 표현 결정권만 연결하며 DOM·레이아웃·크기·조작·규칙·아트 변경 금지. 공용 테마가 기존 역할의 표현을 담당하며 자체 스타일은 OFF/fallback으로 보존한다. 게임판·카드·주사위·타일·토큰·규칙 색·플레이어 식별색은 매핑 대상에서 제외한다. 실제 화면 미확인은 합격으로 표시하지 않는다.
- 게임별 고유 배치 유지. 공용 레이아웃 강제 금지. 갤럭시 S25 Ultra 세로 전체화면에서 화면 하단을 비워 둔 채 카드·보드를 축소하는 설계 금지. 사용 가능한 높이와 폭을 실제 게임 요소에 우선 배정한다.
- 손패·추가 카드·행동·미궁/보드 등 진행 중 생성되는 핵심 영역은 최초 플레이 화면부터 공간을 확보한다. 카드 수, 턴, 대사, 선택 상태가 바뀌어도 다른 조작 위치가 밀리지 않게 고정 슬롯/예약 영역을 설계한다. 비어 있는 슬롯은 안내 또는 자리 표시만 보여준다.
- 턴·라운드·소형 카운터는 기존 상태/기록/메뉴 줄에 합친다. 독립 행을 낭비하지 않으며, 중첩 패널·불필요한 제목·장식 여백을 제거한다.
- 카드/타일의 원본 비율과 텍스트 대비를 보존한다. 이름·기호·핵심 효과의 잘림 금지; 충분한 크기, 줄바꿈, 명암판, 확대/상세 제공으로 해결한다. 작은 글자 강제 축소나 overflow:hidden으로 정보 소실시키지 않는다.
- 일반적인 카드·타일 수량은 영역 자체에서 모두 보이게 배치한다. 공간이 남는데 고정 max-height로 내부 스크롤을 강제하지 않는다. 긴 미궁·대량 구성품·상세 로그처럼 실제 초과하는 경우에만 해당 영역 스크롤을 허용한다. '카드를 선택하세요', '드래그 가능' 등 반복 안내는 별도 행을 소비하지 말고 비활성 버튼·기존 상태표시·접근성 문구로 통합한다.
- 행동 버튼은 공용 고정 조작 영역을 우선 검토하고 터치 44px 목표 유지. 특수 선택·기록·확장 상세는 같은 영역 또는 오버레이/지역 스크롤로 처리하고 페이지 전체 강제 이동은 피한다. 모든 합법 행동과 핵심 정보에 접근 가능해야 한다.
- UI 마스터는 게임 한 종씩 수정→병합→실제 Pages 배포 성공 확인 후 다음 게임에 착수한다. 동일 게임 동시 수정 금지, 최신 연출/규칙/AI/저장/프로토콜/에셋 ID 보존. 배포 우선순위는 UI 마스터에게 부여하며 별도 품질 검사를 배포 조건으로 삼지 않는다. 필수 배포 계약은 SDK-RELEASE-GATE 기준.
 
## UI SURFACE V1 공용 입체 표현 (2026-12-09)
- Flip7 참고 화면 P0: 3~6인 모바일 세로 가변 좌석, 중앙 실제 덱/최근 카드/상태, 내 카드 7열·숫자 카드 7칸 진행 표시, 멈춤 왼쪽/한 장 더 오른쪽 고정 행동 영역. 상대 공개 카드를 5열(홀수 마지막 좌석 6열)로 줄바꿈하고 정상 수량 내부 스크롤 제거. 불필요한 기본 장식 테두리 제거, 턴/버스트/멈춤 상태 유지. 기존 V4 테마 색·설치 아트·카드 FX·대사·모드·규칙·AI·저장·연결 유지. 참고 이미지의 가상 타이머·중복 경고·정적 점수는 구현하지 않음. 배경·카드 신규 그림은 후속 P1. 실기 검수 전.
- V1.8: 최신 V1.7 이후에도 공용/테마 사용자 스킨·RC1 화면 프레임·구형 공용 버튼 down/off 위임으로 테두리가 재등장할 수 있던 우회 경로 차단. V4 표준/Flip7 공통 `isFramelessRole`/`suppressSharedFrame` 사용, 공용 장식 역할은 procedural 무테만 표시하고 원본 데이터는 보존. 게임별 직접 설치한 역할 이미지, 기능 슬롯/아이콘, 선택/키보드 표시, 카드·보드, 명시적 V2/V3/OFF는 보존. 미매핑 게임 자체 CSS 테두리는 별도 게임별 시각 검수 대상. 실제 기기 확인 전.
- **V1.7 사용자 확정: 10개 V4 테마 공용 장식 테두리 전면 제거.** 기존 `masterFrameKit` 및 35개 에셋 원본/ID는 삭제하지 않고 호환용으로 보관. 표준 V4 및 Flip7 호환 경로에서 기본 프레임 이미지 변수를 더 이상 공급하지 않으며, 모든 지원 버튼·대화상자·일반/로그 패널·말풍선·카운터를 무테 입체 표면으로 전환. 플레이어/테이블 패널은 기존 기하 유지하고 무테 평면, 아바타/모서리 장식 제거, 구분선은 단순 기능선. 선택·활성/포커스 표시 및 게임 고유 규칙 색·보드/카드·기존 사용자 설치 이미지·OFF/구형 V2/V3는 보존. 설정에서 폐기된 프레임 샘플 제거. 이전 opt-in 및 프레임 우선 지침은 V1.7로 대체. 그림 클릭 FX의 적용 범위는 변경하지 않음. 게임별 실기 확인 후검수.
- 아카이브 버튼 가독성 수정: 기본 surface selector의 높은 specificity가 역할별 face 값을 덮는 문제 제거. `--archive-face`/`--archive-ink`를 동일 역할 규칙에서 쌍으로 결정(밝은/황금/선택=짙은 글자, 청색/위험=밝은 글자, 비활성=회색 바탕과 짙은 글자). 작은 보조 문구·영문도 동일 대비, 설치 아이콘/기존 입체 및 그림 FX/게임 레이아웃 유지. 실제 모바일 화면 확인 전.
- 아카이브 V1.6: 사용자 게임 준비창 실기 피드백. 상위 shell의 custom property 참조가 상속 전에 계산되어 색상과 무관한 갈색 측벽을 만들던 문제를 버튼 자체에서 색상 기반 shadow 변수를 계산하도록 수정. 동일 재질의 명암 그라데이션, 6px 측벽/4px 눌림 유지, 접촉 그림자 축소. 준비창·이어하기·자리 뽑기 패널은 청색/황금 조화의 일체형 표면, 내부 좌석 영역은 얕은 음각, 버튼 및 제목/본문 연단된 칼날 적용(웹폰트 실패 시 명조 폴백). 기존 메인 팔레트·사용자 설치 외곽 배경·그림 FX·게임 카드·게임 내부·조작 및 저장 계약 유지. 실제 기기 재검수 필요.
- 아카이브 메인 시범: 게임 V4 어댑터와 별개인 본체 shell/nav에도 `surfaceProfile('classic','button-normal')` 변수와 무테 CSS 연결. 기존 아카이브 청색/황금/밝은 버튼 색 유지, 하단 탭 및 일반 `.btn`에 6px 두께/4px 눌림/선택 표시 적용. 그림 버튼 FX는 기존대로 독립 재생. 게임 목록 카드·FX/UI 시험장·기존 미리보기·게임 플레이·사용자 설치 이미지/폰트 변경 없음. 모바일 하단 탭은 기존 높이 내 여유 확보, 실기 확인 전.
- V1.5 CLASSIC 우노 기본판 시범 적용 승인: 표준 V4 어댑터의 우노/CLASSIC/명시 `data-uno-surface`에 무테 입체 표현 적용. 기록·규칙·적발·턴 종료·정렬·확대·팝업 조작/대화상자/말풍선/기록판 대상. 원형 UNO 특수 버튼·규칙색 선택·카드·테이블·좌석은 고유 표현 보존. CLASSIC 우노 기본 폰트 폴백에 DNFForgedBlade Medium/Bold 공식 웹폰트 우선 추가(사용자 설치 폰트 및 자동 폰트 OFF 우선). 출처 https://df.nexon.com/data/font , Copyright (c) 2023 NEOPLE Inc., 원본 CDN 그대로 사용. 타 게임/테마·규칙·AI·저장·연결 변경 없음. 실제 모바일 화면 및 외부 CDN 로딩 후검수.
- V1.5 CLASSIC 게임형 서체 비교: 공식 네오플 DNFForgedBlade Medium 500/Bold 700 웹폰트 원본 URL 사용, 출처/저작권 표시. 설정 입체 샘플에서만 기본 게임체와 Noto Serif KR을 전환 가능. 실제 게임 기본 서체, 기존 설치 폰트, 아트/설정 저장값 불변. 외부 CDN 실패 시 Noto Serif KR/명조 폴백. 사용자 시각 확인 전 전체 적용 금지.
- V1.4: CLASSIC 기본 본문/표시 서체를 Noto Serif KR 우선으로 일치, 기존 Google Fonts 요청에 400/600/700 추가. 입체 미리보기 버튼 600, 본문 400, 카운터 700. 기존 설치 사용자 폰트 우선순위와 폴백 유지, 다른 테마 선택/게임 기하/아트 변경 없음. 웹폰트 로딩 실패 시 기존 명조 계열 사용. 실기 확인 전.
- V1.3 사용자 요청: 입체 UI 샘플 전체의 장식 프레임을 모든 상태에서 제거(`data-surface-frame="off"`). 기존 V4 비교 샘플, 본체 재질/명암/측면, 4px 눌림, 선택 강조 및 키보드 포커스 보존. 원본 프레임 및 기존 게임 변경 없음. 실제 화면 확인 후 적용 여부 결정.
- V1.2 사용자 피드백: 눌림은 유지(4px), 별도 원목 받침처럼 보이는 고정 측벽 색과 강한 외곽 백색 베벨을 제거. 역할별 본체 색을 측벽에 혼합하고 그림의 금속 테두리 자체가 광원을 담당하도록 조정. 버튼 9×11px, 패널 10~11px, 소형 6px로 조정하고 모서리 형태 정리. 설정 미리보기는 2열 유동 그리드로 폭 제한. 그림 원본은 미변경, 실제 프레임 투명 여백/형태는 아직 별도 검수하지 못함. 게임별 적용 및 실기 검수 보류.
- V1.1 사용자 실기 피드백: 기존 4×5px 버튼/5px 패널/2px 소형 프레임은 거의 선처럼 보여 입체감이 부족함. 명시 opt-in에서만 기존 이미지 border-image-width를 버튼 9~11px 세로·11~13px 가로, 패널 10~12px, 소형 6~7px로 확대한다. 기존 테두리 하나만 사용, 6~7px 버튼 측벽·4px 눌림 이동·상단 광원/하단 음영 강화. 미리보기는 안쪽 여백/행 간격을 확보한다. 실제 게임의 프레임 폭은 해당 슬롯에서 글자/조작과 겹치지 않도록 적용 때 확인할 것. 게임별 opt-in 및 신규 아트 제작은 아직 없음.
- 기존 V4 프레임 키트 35종과 9-Slice를 그대로 재사용한다. 별도 테마 엔진·자산 ID·저장 설정 추가 없음. `core/ui-surface.js`는 테마별 원목/황동/소프트 재질, 버튼/일반·모달·로그 패널/말풍선/정적 수치의 깊이와 광원·접촉 그림자·눌림·선택 변수를 제공한다.
- `src/ui-surface.css`는 명시적 `data-ui-surface="on"`이 있는 V4 소유 요소에만 작동. V4 표준 및 Flip7 호환 렌더러가 동일 변수를 부여한다. 사용자 설치 이미지가 정상 로드되면 입체 보강 제외, 카드/보드/좌석/화면 전체/아바타/장식 제외. 기존 9분할 테두리 위에 두 번째 테두리 추가 금지. 고정 슬롯/크기/패딩/텍스트·정적 숫자 및 게임 규칙/AI/저장/연결 불변. 모션 감소 설정 준수.
- 공용 설정 THEME MASTER V4에 실제 눌러보는 버튼 및 패널/말풍선/점수판 샘플 제공. AUTO 전체 샘플은 CLASSIC 대표 예시(저장값 변경 없음). 공용 구축 단계에서는 게임별 opt-in 미실시. 다음 단계 우노부터 필요한 역할만 명시 적용 및 실기 검수. 신규 PNG 제작 없음.
 
## 테이블형 UI P0 (2026-12-09)
- 우노를 시범 모델로 사용한다. CSS 원목/테두리 테이블 그림 제거, 설치 bg 원본을 독립 배경으로 표시하며 미설치 시 기존 단색 계열 배경 사용. 향후 공용 테이블 아트는 배경 위치/크기, 상대 좌석 높이, 중앙 더미·하단 손패 위치를 게임별 CSS 변수(`--scene-bg-x/y/size`, `--scene-seat-drop`, `--scene-opp/pile/hand-shift`)로 매핑. 이미지 생성/신규 공용 배경 등록은 별도.
- 상대 손패는 공개 장수만큼 동일한 카드 뒷면 렌더링, 많은 장수는 겹침 압축. 숫자는 13장 이상 보조 표기, 비공개 앞면·ID 사용 금지.
- 공용 카드 `scatter-stack` 옵트인: 공개 카드 ID 기반 고정 각도·좌표, 최근 최대 5장만 렌더링, 최상단 카드 검사, 선택형 영역은 기존 column fallback. 뽑기 덱은 정돈된 불투명 뒷면과 수량 기반 적층 유지. 카드 비행 중 직전 공개 더미 유지, 착지 후 갱신. 기존 stack과 다른 게임은 변경 없음.
- 캐릭터·상대 뒷면·말풍선 레이어 고정, 말풍선은 조작 차단 금지. 실제 새 배경 아트 좌표 조정 및 전체 모바일/가로/다인 화면 검수는 P1. 규칙·AI·저장·연결 변경 없음.

## 캐릭터 스탠딩 공용 규격 (P1~P4, 2026-12-08)
- S4 프레이밍 V2 (2026-12-09): V1의 실루엣 맞춤 강제 축소 폐기. 얼굴·상반신 체감 크기가 우선, 지정 zoom을 그대로 적용하고 기준 눈높이 34%에 최대 11% 하향 보정만 허용한다. 모자·귀·어깨 일부 크롭 허용, 원본 비율 유지. 100종 실제 원본에서 산출한 기존 얼굴 크기 기반 보정 좌표 및 JSON version=1은 그대로 호환된다. 프리렌의 허리까지 보이는 3/4 스탠딩 구도·채색 품질을 향후 아트 재제작 기준으로 검토하되 이번에는 이미지 및 에셋 ID를 수정하지 않는다. 실제 원본 100종으로 파생 프레임 미리보기 생성, 실기 및 게임별 슬롯 미검수.
- S4 P2 캐릭터 검수 교환: 도감 > 캐릭터 JSON 관리. `boardarchive-character-review.json`은 활성 캐릭터 ID/이름, 설치된 원본 data URL 5종, 기존 수동 보정값, 설치 누락 목록, 공용 프레임 규격만 내보낸다. `boardarchive-character-framing.json`은 format=`boardarchive-character-framing`, version=1, entries=[{id,mood,x,y,zoom}]의 경량 파일. 가져오기 전 ID·표정·수치 범위·중복 전수 검증 및 갱신 개수 표시, 확인 후 로컬 저장 1회 성공 시 캐시 무효화, 없는 항목 유지. 원본 이미지·게임 자산·전적·세이브 변경 없음. 기기 원본 검수는 실제 검수 파일 수령 후 진행.
- S4 공용 프레이밍 V1 (2026-12-09): `core/character-framing.js`에서 설치 원본의 알파 경계 및 초기 눈 좌표 추정값을 읽어 288×384 파생 이미지, 눈 중심 X=50%, Y=29%의 고정 프레임으로 변환한다. 비율 유지 및 머리/좌우 실루엣 보호, 하단은 필요 시 크롭. 도감·프로필·공용 5표정·구형 스플렌더·민트 iframe은 동일 파생 소스 경로를 사용하며 게임은 기존 슬롯 크기만 유지. 기존 20명 CSS 추정값은 공용 초기값으로 이관(실제 눈 검출/실기 합격 아님). 도감의 위치·크기 보정에서 표정별 눈 중심/확대 수동 지정, 로컬 저장 및 자동값 복원 가능. 원본 IndexedDB, 에셋 ID, 게임 규칙·저장·AI·연결 불변. 캐시는 메모리, 게임 시작 전 해당 참가자만 준비; 원본 누락·디코드 실패 시 원본 fallback. 수동 보정은 해당 기기에만 보존되고 이미지 백업과 별도. 실제 설치 이미지 100장 검수 및 모바일 UI 검수 미수행.
- S4 특수 7차: 스플렌더 기본/확장·세븐 원더스 듀얼·반지의 제왕 듀얼·민트 딜리버리. 스플렌더 전용 렌더러에 로컬 선택 프로필 연결(공용 5종만), 상대 기존 배치 유지. DUEL 공용 공개 차례/결과 연결, 공식 SOLO 지도자 대체 금지. 민트 iframe 초기 로컬 메시지에 검증된 5종 전달, 프레임 안에서 공개 차례/승패 선택, 솔로 AI 그림 유지. 네트워크 게임 상태/프로토콜·규칙·AI·저장·기존 에셋 ID 불변. 실기 미검수, iframe 전송 크기 확인 필요.
- S4 저위험 6차 묶음: 레일로드 잉크·티켓 투 라이드·플래시 포인트·보난자·참새작. 기존 좌석에 설치 스탠딩 무프레임 및 공개 차례/결과 연결. 레일로드 잉크 내 배치 상태만 감정 연결, 참새작 비공개 론 선택 감정 제외, 플래시 포인트 전문직 그림 보존, 보난자 shadow DOM 안 내 초상 추가. 민트 딜리버리는 iframe 주소 전달 구조로 별도 작업. 지도·카드·패·규칙·AI·저장·연결 불변. 실기 미검수.
- S4 저위험 5차 묶음: 패치워크·아줄·캐스캐디아·쿼클·라비린스·타이니타운. 기존 좌석 크기와 보드/드래그 유지, 설치 스탠딩만 무프레임 및 공개 차례·결과 연동. 라비린스 보물 획득 반응, 타이니타운 기존 상단에 내 선택 초상 추가. 지도·말·자원·카드·규칙·AI·저장·연결 불변. 실기 검수 별도.
- S4 저위험 4차 묶음: 스카이조·더 게임·미니빌2·프로젝트L·킹도미노·드래프토사우루스. 기존 좌석 크기 유지, 설치 스탠딩만 프레임 제거 및 공개 차례/최종 결과 연동. 더 게임은 기존 제목 행에 선택 초상, 킹도미노는 기존 내 왕국 초상 슬롯을 비테마에서도 사용. 타일 소유 마커·보드·드래그·규칙·AI·연결·저장 불변. 프로젝트L 솔로에는 상대 추가 안 함. 드래프토사우루스 내 선택 상태만 감정 연결. 실기 검수 별도.
- S4 저위험 3차 묶음: 스시고·포인트 샐러드·오하나미·퀵스·라스베가스·캔트 스탑. 스시고 인간 좌석 공용 avatar 누락 수정, 오하나미 기존 제목 행에 내 초상 추가, 나머지 기존 슬롯 유지. 설치 스탠딩만 무프레임, 공개 차례·결과 감정 표시. 동시 선택 게임은 내 선택 단계만 사용하며 상대 비공개 선택 노출 금지. 카드·보드·주사위·규칙·AI·저장·연결 변경 없음. 실기 검수 별도.
- S4 저위험 묶음: 노땡스·라마·플립7·야추·젝스님트·폭발고양이. 기존 좌석/카드/주사위 영역 유지, 설치된 스탠딩에만 프레임 제거 및 차례 강조, 공개 이벤트와 결과 감정 연결. 라마는 내 점수 행에 선택 캐릭터 추가, 플립7/폭발고양이는 내 슬롯만 제한 확대. 다른 플레이어의 비공개 선택·AI·규칙·저장·연결 불변. 실기 검수 별도.
- S4 게임별 적용 1차(오노99·로보77·DOS): 내 캐릭터 슬롯 50×68px(PC 69×92px, 저높이 가로 36×48px) 고정, 투명 스탠딩 및 현재 차례 발광. 기존 이모지 fallback, 점수·생명칩·손패·조작 유지. 공개 차례/위기 탈출/조합/벌칙/탈락/결과 감정 연결. 원격 프로필 전송 및 실기 확인은 별도.
- S4 로컬 플레이어 스탠딩: 선택된 `profileBadge.avatarCharacterId`의 완전한 공용 5종을 인간 좌석에도 렌더링한다. AI identity·대사·연결 프로토콜·저장 키 불변, 미선택/미설치 시 기존 초상화 유지. 공용 최종 결과 감정 지원, UNO 공개 차례·UNO 선언·벌칙 감정 및 상대와 같은 무프레임 실루엣 표시. 다른 게임 좌석 크기는 각각의 기존 배치 유지. 원격 참가자의 선택 캐릭터 전송은 미지원.
- UNO 코드형 테이블 시범: 신규 이미지 없이 CSS 원목 테이블/조명, 곡선 상대 배치, 공개 손패 수, SVG 방향 화살표, 공용 카드 엔진 fan(8장 이하)/overlap(9장 이상), 원형 UNO 조작을 적용. 기존 설치 배경은 삭제하지 않고 시범 장면 뒤에 보존한다. 규칙·AI·연결·저장 및 카드 ID 불변. 실기 배치와 터치 품질은 배포 후 확인.
- UNO 기본판 오픈 테이블: 상대·중앙 게임판·손패 배경 패널과 프레임을 투명화한다. 테마 프레임 덮어쓰기 차단, 카드·버튼·말풍선·좌석 기하 및 기존 배경 유지. 활성 차례는 이름 색상·화살표로 표시. 실기 가독성은 배포 후 확인.
- S4 공용 대표 초상화 규격: neutral 스탠딩 원본과 얼굴 중심 프로필 프레이밍은 분리한다. 도감 썸네일·프로필 선택·공용 정적 아바타에서 캐릭터 ID별 확대율과 세로 크롭 기준을 사용해 눈높이를 맞추고 머리·턱·가슴을 보존한다. 20명 초기 보정치는 사용자 도감 스크린샷에서 추정한 값이며 실제 설치 원본 및 실기 재확인 필요. 원본 5종·기존 저장 키·예비 초상화·전체 스탠딩·게임 좌석 배치는 유지. 신규 캐릭터는 기본 프레이밍으로 표시 후 개별 보정치를 추가한다.
- P1-02 오노99·로보77·DOS: 공용 compact-cards 상대 영역을 인원수별 독립 실루엣/정보/말풍선 슬롯으로 배치. 단일 상대는 확대하고 다인·가로는 공간에 맞춤. 설치 스탠딩의 원형/배경 제거 및 하단 정렬, 미설치 초상화 유지. 공개 차례 및 최종 결과 감정 연결. 기존 카드·합계·생명칩·DOS 조작과 규칙/AI/연결/저장 보존. 긴 대사는 예약된 두 줄로 제한되며 실기 품질은 배포 후 확인.
- P4 게임별 캐릭터 UI: 공용 엔진 유지, 원형 프로필을 강제하지 않고 설치된 스탠딩만 독립 실루엣 영역에 배치한다. 모바일·PC·가로 저높이에 맞춰 게임별 예약 공간과 정보 배치를 조정하고, 카드·점수·말풍선·터치 영역을 침범하지 않는다. 그림 없음은 기존 아바타 유지. 우노 기본판부터 진행: 상대 스탠딩 전용 슬롯 및 공개 턴/최종 결과 연결; 실제 화면 품질 확인은 배포 후.
- P3 공용 고정 슬롯: 일반 호스트/참가자 `ctx.avatar`를 사용하는 AI 좌석은 기존 크기 안에서 공용 5종을 표시한다. 로컬 스플렌더 기본판 전용 배치는 우선 유지하며 확장판 상대 표시에도 공용 아바타를 연결한다. 활성 다인 가능 게임 40종의 진입/공용 모듈 소스에 공용 avatar 호출 확인(실제 화면 전수 검수는 별도). 완전한 세트만 사용, 로딩/실패 시 기존 아바타 또는 기본 감정으로 복귀. 로컬 공개 대사 이벤트(start/good/bad/overtaken/thinking/win/lose) 및 최종 순위에 따라 갱신; 기타 이벤트와 게임별 생각 상태는 명시 어댑터가 필요하다. 연결 참가자는 기본 및 공개 결과 지원; 이벤트 추가 전송 없음. 인간 플레이어는 기존 프로필 유지. 게임별 돌출/확대와 공용 호출을 사용하지 않는 화면은 별도 UI 작업. 규칙·AI·저장·연결 계약 불변.
- 개인 프로필 초상화: `familyProfiles.v1`의 선택적 `avatarCharacterId`로 활성 공용 캐릭터를 선택한다. 기존 닉네임·이모지·색상·기록과 AI `characterId`는 불변. neutral 스탠딩 우선, 없으면 기존 공용 초상화, 둘 다 없거나 퇴역하면 기존 이모지. 도감·자리 선택·개인 프로필·공용 아바타는 `characterPortrait`로 같은 기본 이미지를 조회한다. 기존 수동 초상화는 예비 이미지로 보존하며 다시 설치할 필요 없다. 신규 활성 캐릭터는 선택 목록에 자동 추가. 이번 단계는 기기 로컬 표시만 지원하며 기존 연결 메시지·감정 엔진은 변경하지 않는다.
- 공용 `core/character-standing.js`: `createStandingRenderer`, `standingMood`, `STANDING_MOODS`. 기존 캐릭터 ID·AI·대사·아바타·저장 계약을 유지한다. 그림 없음/불완전/로드 실패 시 기존 아바타 표시.
- 게임 자산 슬롯 `standing-<characterId>`의 순서는 기본·기쁨·집중·당황·패배(0~4). 384×512 투명 WebP 기준, 하단 기준선·얼굴 크기·화풍 통일, 자세 변화 허용. 텍스트/프레임/감정 기호는 그림에 넣지 않는다. 기존 스플렌더 프리렌 5종 JSON 호환.
- 게임별 공개 상태를 감정에 매핑하고 공용 렌더러로 표시한다. 게임별 크기·돌출·말풍선·좌표는 기존 레이아웃 담당. 상태 우선순위 결과→반응→생각→긍정→기본. 공용화 P1은 스플렌더 로컬 시범만 이관; 다른 게임·연결 적용은 별도 단계. P2 공용 저장소는 아래 규격으로 확정. 선택된 캐릭터만 사전 로드, 종료 시 해제.
- P2 공용 자산: 기존 `boardarchive-assets` schemaVersion 1, `gameId: all`, `images`에 `standing:<characterId>:<mood>` 저장. mood는 neutral/happy/thinking/surprised/defeated. 기존 공용 이미지 설치·백업·내보내기 경로를 재사용한다. `ctx.standingArt(id)`로 조회; 5종 완전한 공용 세트 우선, 불완전하면 기존 게임별 세트(번호 보존), 그것도 없으면 원래 아바타. 공용과 게임별 세트를 섞지 않는다. 기존 설치분 삭제·강제 이전 없음. 스플렌더 기본판 로컬만 실제 연결, 나머지는 게임별 어댑터 적용 필요. 감정 우선순위·5종 ID는 P1 그대로 유지.
- 배포 전 실제 게임 검수 강제 금지. 실기 결과는 별도 기록.

## THEME MASTER V4 — 통합 재건 (현행 개발 방향)

2026-12-06 사용자 승인. 기존 Legacy/V2/V3를 대체하는 단일 표현 결정권을 설계한다. 아래 V2 기록은 역사적 호환 계약이며 운영 전환 완료 선언이 아니다.

## V4 현행 운영 및 신규 게임 적용 기준 (2026-12-07)
- 기존 40종 일반/32종 연결 배포와 실제 입장 검사 성공: PR #230, 9bbb7477. 새 등록 6종(마치코로2·레일로드 잉크·팜 아일랜드·푸드 체인 아일랜드·포 노스우드·타이니 타운)은 V4 기본 후보에 추가하며 마치코로2·레일로드 잉크 연결도 검사한다. Project L(실제 데이터 미설치), Mint Delivery(iframe), Agent Decker(자동 제외)는 보류.
- 운영 결정은 core/theme-master.js → src/theme-master-bridge.js → src/host.js의 단일 attachGamePresentation. V4 기록이 존재하면 구형 저장값은 읽지 않음. V4 값이 없으면 기존 설정을 읽기 전용 투영. 호환 컴포넌트 지정은 개별 해제만 허용. 저장·에셋 ID 자동 변경 금지. V4 설정·숫자 FX·구형 진단 UI의 생성 경로 분리. 구형 V2/V3는 실제 렌더러/호환 resolver 의존이 있으므로 물리적 삭제 금지. 정상 V4 경로에서 독립 구형 선택 금지. 아래 기록의 trial/보류 문구는 그 당시 이력임.
- 신규 게임 담당은 등록부와 core/theme-spec.js 추천 테마를 확인하고, 일반 V4 대상 목록에 ID를 추가. 연결 지원 시 연결 목록도 추가. 기존 native data-ui-role 또는 ctx.ui.role 사용 권장. 없는 경우 src/theme-master-roles.js에 명시적 조작 버튼만 매핑. 카드/타일/주사위/토큰/게임판·숫자 이미지·레이아웃/규칙/AI/프로토콜은 각 담당 소유. 무조건 button 전역 선택 금지. 고유 에셋 우선. 정적 HUD 수치는 폰트, FX atlas는 일시적 변화에만.
- 신규 게임 전환 전 등록/영구 ID·빌드·기본 부팅·연결 계약 필수 게이트 유지. 배포 뒤 실제 기본 모드 입장/역할/숫자/설정 불변/종료 정리/모바일 390~430px 및 1280px 확인. 연결은 양쪽 독립 테마와 실제 상태 수신 확인. 전체 경기·확장·재대결·실기 디자인은 각각 별도 합격 표시. 전수 V4 브라우저 비교와 테마별 스크린샷을 CI 아티팩트로 보존. 미검증은 합격으로 보고하지 않는다.

- 12~16단계 1차 배포 PR #258 / 0346f7a0 성공, 24/24 계약 및 10종 실제 프로필 화면 통과. 신규 6종 중 마치코로2는 판본 선택 역할 누락을 후검수에서 발견, 해당 조작 버튼의 명시 매핑과 판본 선택 후 상태 수신 검사 보완. 우노 로컬 완주 통과, 실서버 카드 클릭 3초 시간 초과는 실패로 기록하고 실제 입력 대기 한도를 10초로 조정(실패 무시 금지). 현재 방장 '한 판 더'는 leave 후 설정으로 이동, 참가자는 홈으로 이동. 같은 방 재대결 구현·검사는 별도 연결 기능이며 테마 변경으로 추가하지 않음. 기존 렌더러 및 저장 키 삭제 없음.
 
- P0 신규 게임 보완: 팜 아일랜드 실제 행동/확정 버튼 및 카드 목록 보호, 푸드 체인 아일랜드 종료/대화상자, 레일로드 잉크 조작, 포 노스우드 옵션/정보, 타이니 타운 상단/대화상자 조작 역할을 명시 매핑. 마치코로2는 #259 기존 수정 유지. 실제 기기·전체 경기 검수는 배포 후 별도 확인.

- 2026-12-07 사용자 확정: 테마 마스터는 일반 UI·서체·정적 숫자만 담당. 숫자 FX의 선택 정책·이미지·모션·팝업·카운트업·폭발은 전부 통합 연출 마스터 단독 책임. V4 본문·제목·정적 숫자는 실제 UI 테마에 종속. 과거 독립 font 컴포넌트/개별 게임/전체 지정은 저장을 보존하되 V4에서 적용하지 않는다. 테마별 사용자 서체는 선택된 테마의 자산으로만 사용한다. 디자인 탭은 단일 테마 선택, 폰트 파일은 자산 관리, 숫자 FX는 플레이/연출. 기존 FX 선택/실행 계약은 이번에 변경하지 않고 연출 담당에게 이관한다. 프라이데이 HUD·행동창·게이지·정보 패널 누락과 청록색 자체 CSS를 보완하되 게임 고유 배경·카드·규칙 의미 색상·레이아웃 보존.
- P2 프레임 키트: 생성 원본 9장 → 주문형 WebP 35종(버튼 3계열×5상태, 패널 3, 모서리 4, 구분선 4, 아바타 프레임 3계열×3상태). `assets/ui/v4-p2/` 및 `masterFrameKit` / `masterFrameVars` 단일 계약. 10종 소재·색조 위에 9-Slice hollow border-image를 올리고, hover(마우스), active(누르는 동안), aria-pressed/aria-selected/data-selected, disabled(네이티브·ARIA)로 상태를 선택한다. 기존 아트(사용자 설치 역할/게임 카드·보드·배경·프로필)는 우선하며 성공적으로 디코딩된 사용자 스킨을 덮지 않는다. V4 기본 RC1 중 P2가 커버하는 역할만 신규 프레임 기본값으로 전환; RC1 원본 및 구형 렌더러는 그대로, 미지원 역할 유지. 기존 역할 ID와 기하 변경 없음. 명시된 avatar/decor 역할에만 장식, 방향은 data-corner의 4방향 재사용. Flip7 V4 경로 및 설정 미리보기 동기화. 기본 UI 재질·텍스트 보존, 미로딩 시 기존 CSS 테두리. 초기 precache 제외, 주문형 미디어 4 MiB 상한 유지. 실제 기기 품질은 배포 후 검수.
- P1.2 질감 강화: 10종 공통 procedural 합성을 overlay(기본 어두운 면) / soft-light(캐주얼 및 밝은 면) / multiply(밝은 원목·양피지 및 위험 버튼)로 분리하고, 전경 대비의 극단값을 고려하여 색 덮기 강도를 자동 제한한다. 480–700px 재질 스케일 및 CSS 입체 테두리, V2 가족별 패널 규칙보다 V4 우선, 설정 미리보기와 Flip7 V4 경로 동기화. 설치된 사용자/RC1 이미지와 게임 고유 배경·구성품·레이아웃은 유지한다. 실제 화면 품질은 배포 후 확인한다.
- P1 질감 합성 1차: 배경 마스터의 기존 WebP 10종만 재사용(신규 이미지 0종). `MASTER_TEXTURES`가 테마별 배경/UI 질감을 결정하고 색조·입체감·테두리는 CSS로 합성한다. 배경은 기존 미설치 영역에만, 버튼·패널·점수판·말풍선은 V4 procedural 역할에만 적용한다. 사용자/기존 RC1 이미지, 카드·게임판·타일·주사위·프로필 아트/기하, V3 진단 경로는 보존. Flip7 V4 전용 호환 렌더러에도 동일 질감을 투영. 이미지 오류 시 기존 코드형 색/질감 fallback. 질감 WebP는 초기 precache에서 제외하고 첫 사용 시 캐시하며 기존 주문형 4 MiB 예산에 합산한다. 기존 3 MiB 초기 상한은 유지한다. 실제 디자인 품질은 배포 후 사용자 확인.

## V4 1단계 계약
- `core/theme-master.js`: 단일 읽기 전용 결정 API, V4 설정 스키마, 기존 V2/V3/Legacy 투영 및 명시 OFF 보존. 이전 저장 키 삭제/자동 쓰기 금지. 기존 사용자 컴포넌트 핀은 명시 해제 전까지 호환 예외로 보존한다.
- 기본 테마 추천은 기존 canonical ID와 자산 키를 유지한다. 하나의 선택으로 모든 비고정 표현 영역을 결정한다. 기존 게임 아트, 레이아웃, 카드 숫자 이미지, 구성품 고유 아트, 저장 데이터, AI, 연결 프로토콜은 변경 금지.
- 정적 HUD 숫자는 폰트, 일시적 delta FX만 공용 숫자 아틀라스 후보. 폰트/아틀라스/배경 자산의 설치 자체를 테마 선택으로 간주하지 않는다.
- 기존 V3 투영/프로필은 호환 의존으로 재사용하고 새 호스트를 중첩하지 않는다. 런타임 전환은 다음 단계에서 host/guest 공통 경로와 자산 resolver·renderer를 함께 검증한 뒤 진행. 현재 단계에는 기존 호스트 호출 및 저장소 변경 없음.
- 검증: tests/theme-master.test.mjs 및 기존 V3·배정·숫자·자산·호환 계약; 실제 기기 및 사이트 품질은 별도. 이후 CLASSIC 실화면, 설정 UI, 공용 배경, 10개 프로필 및 전 게임 전환 후 구형 실행 경로 폐기.

## V4 2~4단계 시험 연결
- 기존 호스트의 호환 렌더러를 단일 경로로 재사용한다. V4 설정 읽기 → V4 결정 → 호환 역할 렌더러로 투영하며 별도 CSS를 중첩하지 않는다. `?themeV4=classic` 또는 `?themeV4=auto`에서 노땡스·스플렌더·패치워크·쿼클·스카이조만 시험 대상으로 삼는다. URL 없이 입장하면 운영 동작을 유지한다. 저장 키 자동 쓰기/이행 없음. 명시 OFF·부분 OFF는 시험하지 않는다.
- 설정에 시험 실행 링크 추가. 기존 폰트 선택·공용 숫자 FX·UI 역할·배경 호환 경로 사용, 카드/게임 파일 수정 없음. 실제 Chromium 화면/점수·설정 불변 테스트와 스크린샷은 CI 검증 대상으로 추가. 별도 실기 디자인 합격 전 기본 전환하지 않는다.
- 기존 렌더러와 핀은 아직 호환 계층으로 유지. V4 단일 설정 편집 및 10종 디자인 완성·전체 전환·구형 코드 폐기는 후속.

## V4 CLASSIC 구성품·공용 배경·설정 시험
- 기존 CLASSIC RC1 및 사용자 자산 우선, 코드형 원목/황동 보조 표현은 미설치 역할에 한정. 레이아웃·카드·버튼 치수 변경 없음.
- 10종 공용 코드 재질 배경 카탈로그 `commonBackground`, 게임 고유 배경과 설치된 기존 아트 우선. 이미지 기반 공용 배경 묶음은 현 main에서 미확인, 별도 이미지 제작/설치 없음. 기존 배경이 없을 때만 호스트 보조 배경을 적용한다.
- 설정 화면에서 명시 저장 시 V4 키만 기록하고 기존 키/자산을 보존. `?themeV4=saved` 시험 진입에서 선택을 읽으며 일반 진입은 기존 운영 경로 유지. 저장·재입장·기존 설정 불변 검사 추가. 아직 전 게임 기본 전환 아님.

## V4 10종 재질·전 게임 배정 감사
- `masterFinish` 단일 프로필에서 10종 패널/버튼 질감, 반경, 테두리 광택을 결정한다. 기존 RC1/사용자 이미지 우선, 게임 규칙·레이아웃·에셋 ID 불변. 재질만으로 10종 독립 신규 그림 세트의 완성으로 간주하지 않는다.
- 최신 게임 등록표 전체를 권장 테마·시험 대상·전환 미검증·보류로 나누어 V4 설정에 표시한다. 기존 추천을 유지하고 명시 선택/OFF는 보존. 추가 시험 대상: 라마, 젝스님트, 스시고, 아줄, 보난자. 오하나미는 실제 입장 시 공용 역할 마크업이 없어 패널 표현이 적용되지 않는 것이 확인되어 전환 미검증으로 유지한다. 게임 코드 변경 없이 시험 대상만 조정했다. 기존 5종과 합계 10종. 실제 게임 호스트에서 10개 프로필과 정적 숫자/기하 및 설정 불변 검사를 수행한다. 기본 경로 자동 전환은 아직 하지 않는다.

## V4 전환 후보 묶음
- 기존 10종 점수/역할 시험에 오하나미 추가. 오하나미는 일반 조작 버튼에만 공용 역할 속성을 부여하고 정원/카드/규칙/AI는 보존한다.
- 공용 역할 마크업이 확인된 후보 20종 중 19종을 추천 테마 입장 시험에 추가. 프로젝트 L은 신규 브라우저에서 원작 퍼즐 52종·블록 9종 설치 데이터가 없어 게임 진입이 중단되므로 실제 사용자 데이터로 검수할 때까지 전환 미검증으로 유지한다. 임의 데이터 주입 없음. 게임 시작 화면에 실제 V4 scope/role paint, 기존 설정 불변, 오류 및 종료 정리를 검사한다. 모드·시나리오 선택형은 입장 화면 검사이며 전체 경기 또는 확장 검증이 아니다.
- Flip7 V3 전용 호스트 및 나머지 역할 미정의 게임은 별도 전환. 기본 운영 경로와 네트워크 프로토콜은 변경하지 않는다.

## V4 특수 게임 역할 및 Flip7 전용 렌더러 연계
- 9종 미연결 게임은 V4 전용 명시적 조작 버튼 selector map으로 공용 paint를 적용한다. 기존 data-ui-role을 추가하거나 legacy geometry CSS를 활성화하지 않는다. 카드·주사위·미플·게임판 셀 및 구성품은 제외. 게임 파일 수정 없음.
- Flip7 오프라인은 V4 결정 컨텍스트를 기존 V3 전용 view/숫자 렌더러 계약으로 투영한다. V3의 기존 기본 진입과 URL은 유지하고 V4 시험은 단일 렌더러만 실행한다. 온라인 경로의 별도 검증 및 전용 렌더러 통일은 후속.
- 신규 대상의 실제 기본 모드 입장, 조작 역할, 구성품 미변경, 설정 불변, 종료 정리 및 Flip7 구/신 시험 검증. 프로젝트 L은 설치 데이터 미확보로 계속 보류. 전체 경기/확장/실기 품질 검증은 별개.

## V4 기본 경로 및 단계적 연결 적용
- 검증된 40종 일반 대전의 일반 URL은 V4 저장/추천 선택을 기본으로 읽는다. 연결 기본은 실서버 통과한 우노부터, 나머지 연결 게임은 기존 호환 경로를 유지하며 명시 URL로 시험 가능. Project L/Agent Decker/Mint Delivery 유지. 게임 파일, 영구 ID, 저장 스키마, 연결 패킷·방장 권위 변경 없음.
- Flip7은 일반 대전에서만 V4 전용 렌더러를 사용. 로컬 연결 시험은 통과했으나 운영 Worker 참가자 정산 화면 미도착으로 기본 연결과 명시 V4 연결 시험 모두 보류하고 기존 연결 호스트를 유지한다. 다른 기기의 테마 선택을 강제하지 않는다. 명시 V4 OFF 또는 해석 불가 시 자동 V2/V3 재활성화 금지. `?themeV4=off` 및 명시 `themeV3`는 구형 호환 진단 링크. 구형 설정 편집은 접힌 호환·진단 메뉴로 분리하며 삭제하지 않는다.
- 기본 URL 40종, 저장 및 OFF, 기존 호환 진단, 실제 브라우저 로컬 중계 WebRTC 및 PR에서 운영 Worker WSS 우노 연결·조작·완주 시험. 후보 사이트 파일을 브라우저에서 로컬 제공하며 Worker는 실서비스. 임시방 종료, 코드/토큰 미출력. 다른 연결 게임·전체 경기/실기 품질은 별도 검수. 호환 렌더러 및 저장키는 아직 폐기하지 않는다.

## V4 7~8단계 운영 감사 및 Flip7 연결 재검증
- 39종 비교 완료, 가로 넘침 0종, 진입 중앙값 약 +30ms. 보난자 Shadow DOM 및 마키 fixed-position 호스트의 감사 도구 오류 수정. 동일 버튼 selector 기준 비교, 실패 게임 독립 기록. 최종 감사 결과와 실기 검증은 구별한다.
- 고속(5ms) 실서버 시험에서 기존과 V4 모두 참가자 연결 끊김 재현. 실사용 속도 비교에서는 양쪽 정산 상태 도착 및 WebSocket 오류/종료 없음 확인. 정산 이름은 관점별 '나/방장/손님'으로 달라 좌석별 누적점수와 숫자 정산행을 대조한다. Worker 종료 원인은 고속 시험의 가능성만 확인한 것으로 서버 내부 정책까지 확정하지 않는다.
- Flip7 연결 기본 전환: 기존 전용 렌더러를 방장·참가자에 같은 방식으로 적용. 각자 테마 선택 유지. 게임 규칙/AI/저장 및 패킷 계약 수정 없음. 정상 속도 실서버 두 경로 검증 통과(47646367016): 양쪽 조작, seat별 정산점수·행 일치, busy=false 정산 view 수신, 연결 오류/종료 0회. 고속 부하 시험의 별도 해결은 네트워크 담당 범위.

## V4 9~11단계 통합 후보
- 연결 등록 34종 중 실제 V4 지원 범위 32종 기본 결정 대상. Project L(설치 데이터), Mint Delivery(iframe)는 기존 연결 유지. 실제 방장·참가자 각각의 선택을 존중하며 규칙/AI/저장 키/프로토콜/공용 및 고유 에셋 ID는 변경하지 않는다. 일반/방장/참가자는 host.js의 단일 attachGamePresentation에서 동일 결정값을 공유한다. 각 게임별 레이아웃과 구성품은 보존한다.
- 독립적인 V2/V3 자동 선택은 V4 대상의 정상 입장에서 실행하지 않는다. 기존 render/role/number/skin API, 사용자 설정 투영 및 OFF·명시 진단·미전환 게임의 호환 경로는 의존성이 있으므로 삭제하지 않는다. 구형 실험실과 설정은 고급 호환 메뉴에만 둔다. V4 관리 화면에서 일반/연결 적용 수를 보여주고 비교 링크는 진단으로 접는다.
- 실제 32종 기본 모드 방장/참가자 진입·상태 수신·서로 다른 테마·설정 불변·페이지 오류 비교: 로컬 WebRTC 및 실서비스 Worker 경로 검사. 완주·확장·고속 부하·실기 합격과 구별한다. 미확보 Project L 데이터 및 Agent Decker/Mint Delivery 보류는 유지한다.

## UI 개선 — 현행 게임별 기준 및 과거 작업 추적

2026-12-06 문서 통합. 최신 [AI-GAME-RULES.md](AI-GAME-RULES.md) 7장, [SDK-1.0-DEVELOPMENT.md](SDK-1.0-DEVELOPMENT.md), 테마 마스터의 현행 선택 정책이 우선. 과거 CLASSIC 자동 적용 대상/제외 목록과 작업 당시 버전·등록 수를 현재 배정으로 재사용하지 않는다. UI는 통일하지 않는다.

## 현행 UI 합격 기준
- Galaxy S25 Ultra 모바일 세로 전체화면의 실제 CSS viewport를 활용. 제목 제거는 중복 게임명만; 모드/지도/사건명·설정/규칙/모달·필수 정보·종료/BGM/연결 복귀는 유지. 기본 문서 스크롤 없음, 필요한 손패/지도/로그는 local scroll/zoom/overlay; essential 조작이 잘릴 경우 예외로 문서 스크롤. 전역 overflow:hidden으로 가리기 금지. 데스크톱/태블릿 및 필요한 가로 화면 별도 검증.
- 말풍선은 transient non-modal overlay, 레이아웃 흐름 밖. 대사 때문에 상대·카드·버튼 위치가 변하지 않는다. 말풍선 전용 빈 칸 금지, 중요한 행동을 가리지 않으며 긴 대사 처리/기록 접근 유지. 더 게임의 협력 요청/발언 금지 같은 전술 정보는 지속 표시한다.
- fullscreen은 document.documentElement, 기존 사용자 gesture/실패 안내 및 종료/재접속/정리 계약 유지. 중복 제어 UI 금지. native 각 게임 layout을 보존·개선; 공용 panel/role은 외곽에 선택 적용하고 카드·타일·드래그 대상·지도에 프레임/패딩 강제 금지. 테마 OFF 및 사용자 role override/legacy 호환은 현행 소스·테마 표준 기준. Shadow DOM 격리와 sandbox iframe 메시지 검증 유지.
- 카드/보드/주사위/지도 비율과 아트, SVG viewBox/좌표/카메라/히트 테스트/drag-snap-rotation, 비공개 정보·규칙·AI·저장·영구 ID·연결을 변경하지 않는다. 게임별 핵심 행동·보드·내 카드 우선, 상대/기록은 필요에 따라 압축/확대. 가독성과 44 CSS px 터치 목표, 실제 조작 가능성 우선. 정적 HUD 숫자는 폰트.
- 모바일 360×800/390×844/412×915/430×932 및 실기 S25 Ultra, 태블릿/PC/FHD/UHD/저높이 화면, 최대 인원/모드/확장/긴 손패·팝업·대사·drag·zoom·재접속/비공개 정보 확인. 정적 diff·자동 대전·모의 DOM·브라우저·실기는 구분하고 확인하지 않은 항목을 합격 처리 금지. 배포는 최신 SDK-RELEASE-GATE 기준.

## 모바일 개편 2026-12-05의 게임별 핵심 기록
- 제목/메뉴 정리(1~2), Flip7/UNO/스플렌더/킹도미노/퀵스(3): 카드·시장·왕국·점수판과 주사위 우선. No Thanks/Skyjo/LAMA/젝스님트/포인트샐러드/스시고/폭발고양이(4): 상대 압축, 주 카드판·내 손패 확대, 선택/팝업 보존.
- 인페르노/프라이데이/오니림/에이전트데커/더 게임(5): 전투·덱·문·미션·네 더미 우선. 프로젝트L/패치워크/아줄/오차드·그로브·포리지/스파로폴리스/쿼클(6): 배치판 우선, 기존 좌표·드래그·카메라 보존.
- 플래시포인트/마키/민트딜리버리/티켓투라이드(7): native 지도·노선·hit geometry 및 expert 조작 보존. 보난자/13클루/차그녀/SEALED/오하나미(8): 협상/수사/공개발언/사건 카드/정원 우선, 숨은 정보 및 잠금 보존. 단계별 정적 검토는 최신 실기 합격이 아니다.

## 과거 CLASSIC 적용의 게임별 안전 계약
- 라마·스카이조·포인트셀러드·젝스님트: 칩·3×4 보드·시장·4×5 행, 숨은 정보와 기존 카드 선택 보존. UNO·폭발고양이·스시고·플립7: 색 선택·NOPE·동시 공개·위험 판단/모드 보존. 노땡스·보난자·차그녀: 숨은 칩/패/역할·협상·발언 및 Shadow DOM 격리.
- 프라이데이·오니림·더 게임: 원본 카드 합성, 확장, 협력 정보 유지. 프로젝트 L·스파로폴리스·오차드 3종: 좌표·카메라·드래그·레시피·주사위 보존. 퀵스·아줄·민트딜리버리: 트레이/모드·타일/슬롯·iframe 보안/지도 보존. 플래시포인트·SEALED·티켓투라이드: 맵·셀·노선·퍼즐·시나리오/보호자 잠금 유지. 인페르노·마키·13클루: 전투·순찰·수사 정보 보존. 과거의 배정/제외 기록은 아래 원문에서 확인하며 신규 강제 정책 아님.

## 통합한 단계별 원본 (역사 기록, 신규 지침 아님)
- 모바일: [MOBILE-UI-RESET-STAGE1](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE1.md) · [MOBILE-UI-RESET-STAGE2](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE2.md) · [MOBILE-UI-RESET-STAGE3](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE3.md) · [MOBILE-UI-RESET-STAGE4](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE4.md) · [MOBILE-UI-RESET-STAGE5](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE5.md) · [MOBILE-UI-RESET-STAGE6](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE6.md) · [MOBILE-UI-RESET-STAGE7](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE7.md) · [MOBILE-UI-RESET-STAGE8](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE8.md)
- CLASSIC: [UI-CLASSIC-STAGE4](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE4.md) · [UI-CLASSIC-STAGE5](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE5.md) · [UI-CLASSIC-STAGE6](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE6.md) · [UI-CLASSIC-STAGE7](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE7.md) · [UI-CLASSIC-STAGE8](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE8.md) · [UI-CLASSIC-STAGE9](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE9.md) · [UI-CLASSIC-STAGE10](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE10.md) · [UI-CLASSIC-STAGE11-SELECTED](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE11-SELECTED.md)

## 선택형 레이아웃 런타임 계약
2026-12-05 (KST). Source: isolated review branch layout-review-v1; production integration branch layout-sdk-v1.
## Runtime
- core/layout-geometry.js, core/layout-panel-plan.js, src/layout-viewport.js, src/layout-engine.js, src/layout-presets.js, src/layout-zones.js, src/layout-panels.js, src/layout-policy.js, src/layout-game-adapters.js and scoped CSS.
- src/layout-host.js: attachArchiveLayout({entry,host,menuMount,network,onError}); returns policy/getSnapshot/refresh/dispose or null. ctx.layout is presentation-only. Host attaches after successful game mount; disposes on exit/result. Existing guest and network host retain original UI pending network-specific verification.
- All games default to their original layout. The 11 previously reviewed local IDs offer an explicitly optional experimental layout for the current play session only ("실험 배치 (선택)" / "원래 화면 복귀"). Legacy persisted enable flags are ignored. A new game always starts native. "화면 설정" controls density, orientation recommendation, optional panels and fullscreen. Failure returns to native presentation. Unknown/retired/remaining 21 active games preserve original layout. No forced orientation.
- Direct: patchwork, flash-point, azul, uno, ticket-to-ride, splendor, project-l, six-nimmt, kingdomino. Shell only: maquis, mint-delivery; iframe sandbox unchanged. Existing card/dice/character/map/drag renderers own internals. No game data, AI, rules, network protocol, save schema or art changes.
- Public APIs: createLayout, registerZone, updateZone, getZoneRect (client CSS px), subscribe, getSnapshot, setPreferences, setPanelState, refresh, dispose; createZoneLayouts, planHand, planOpponentSeats, placeDialogue; resolveLayoutPreset; createLayoutPreferences; createLayoutMenu.
- Offline precache includes runtime files. Test fixtures and duplicate games from prior branches not imported. Only tests/layout-sdk.browser.py and branch-limited CI workflow accompany production intake.

## 설계·검증 이력 (현행 지시 아님)
- [THEME-ENGINE-V2](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/THEME-ENGINE-V2.md)
- [THEME-ENGINE-HOST-INTAKE](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/THEME-ENGINE-HOST-INTAKE.md)
- [THEME-ENGINE-PAINT-OWNERSHIP](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/THEME-ENGINE-PAINT-OWNERSHIP.md)
- [UI-KIT-SPEC](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/UI-KIT-SPEC.md)
- [UI-UPGRADE](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/UI-UPGRADE.md)
- [LAYOUT-ENGINE-SPEC](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/LAYOUT-ENGINE-SPEC.md)
- [LAYOUT-SDK](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/LAYOUT-SDK.md)


## V4 운영 회귀·성능 감사 (7단계)
- PR #195 운영 Pages 배포 성공. 동일 SHA의 전체 SDK 후검수에서 브라우저 그룹 통과, native 3 그룹 라마 JSON -0 및 우노 AI UNO 외침 확률 실패 확인. 해당 규칙/AI 코드는 V4 범위 밖이며 기존 결과를 합격으로 변경하지 않는다.
- 공용 role observer의 텍스트 전용 변경에서 전체 scope 탐색을 생략하고, 명시 selector map의 class 전환(조상 포함)을 추적한다. 동적 조작 버튼의 disabled/aria-pressed 표시 보완. 게임 규칙, AI, 카드/토큰, 기하 변경 없음.
- 기존 경로 비교용 412×915 실제 브라우저 40종 입장·표현·숫자·가로 넘침·hitbox/종료 정리와 진입 시간 진단. 랜덤 게임 상태 및 실기 차이가 있으므로 시간·기하 차이는 원인 확정이 아닌 감사 지표. 스크린샷은 자동 캡처이며 사람 눈으로 합격 판정한 것이 아니다. 검사에서 모드 선택 화면만 가능한 게임은 해당 화면 기준.

- P3.1 화면 피드백: 우노·젝스님트 공용 이미지 프레임과 기존 inset rim 중복 제거, 프레임 폭 축소. 오니림 좁은 조작 버튼의 min-width/box-sizing/wrap 보정. 드래프토사우루스 플레이어·상태·주사위 주변 정보·굴림/확정/확장 버튼 역할 보완, 보드·우리·토큰·주사위 자체 제외. 프라이데이 위험 선택 묶음에 단일 패널 적용, 카드 아트와 선택 상태 보존. 드래프토 상세 증상은 미확인, 실기 재확인 필요. 규칙/AI/FX/프로토콜 변경 없음.
