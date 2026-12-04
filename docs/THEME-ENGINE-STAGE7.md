# THEME ENGINE V2 — 7단계 설정 마이그레이션 준비

2026-12-04 | 독립 개발 | 기준 main 60ee62ad2bec4f142e45b4e5ede55b1f43f1ffd7

## 이전 단계 결함
6단계 Chromium 재검사 run 47312913578 실패 원인은 갤러리 축약 아이콘 ID에 icon- 접두사가 없어서 createThemeIcon에서 unknown icon 예외 발생. lab.js에서 기존 규격 ID로 정정. 생산 코드는 변경하지 않는다.

## 이행 원칙
기존 uiKitPrefs, fontPrefs, presentationPrefs, 사용자 그림/숫자/글꼴/BGM/캐릭터/게임 저장은 변경하지 않는다. 별도 V2 key themeEnginePrefs와 이행 백업 themeEngineMigrationBackup만 FINAL에서 명시 승인 후 추가하는 계획이다. 기존 storage API는 여러 key를 묶는 트랜잭션을 제공하지 않으므로 현재 단계에는 실제 쓰기 함수가 없다.

- snapshotFromValues / readThemeSnapshot: 지정된 설정 5개만 읽기. 누락과 null 구분, JSON 외/순환값 거부, 복사, 원본 불변. 읽기 시점 원자성은 없으므로 실제 activation은 FINAL에서 잠금/원자적 compare-and-write 필요.
- planThemeMigration: 기존 UI의 5종/auto/off를 4개 표현 컴포넌트(ui/icon/avatar/bubble) 호환 pin으로 변환. tactical/mystic 원래 alias 선택 문자열 보존(레거시 사용자 이미지 우선). 기존 숫자/폰트 추천은 각각 유지(TTR vintage). 기존 number text mode 및 font original/개별 선택/BGM 설정은 원본 저장소 그대로 사용. 배경·주사위 OFF는 원래 렌더러 위임, 미래 미등록 게임은 기본 OFF. 기존 AUTO 제외 4종 유지. 명시 UI 선택은 기존 동작에 따라 유지.
- 35개 등록 게임과 명시적 미등록 legacy game ID 보존. generated compatibility pin은 사용자 명시 V2 선택이 아님. 8단계 자동 배정은 이 provenance를 활용한 별도 승인 계획으로 제공.
- 기존 V2 또는 미래/손상 버전, 백업 존재, 손상된 legacy UI는 덮어쓰기 금지. missing UI는 기존 AUTO 기본값과 동일하게 처리.
- prepareThemeActivation: 새 snapshot과 전부 비교하여 stale 검출, 후보 재생성 검증. 백업 put + V2 put의 순수 연산 목록만 반환. 실제 저장 안 함.
- prepareThemeRollback: 백업 무결성과 후보 일치 검증 후 V2 key 삭제 연산만 제안. 이후 변경된 legacy 설정은 그대로 유지. V2 편집 후 무조건 삭제하지 않음. 백업 보존, 재이행 전 명시적 아카이브 필요.
- migrationParity: 선택 ID 및 OFF 계약 비교(픽셀 동일성 아님). 독립 실험과 실제 사용자 데이터/저장소를 연결하지 않음.

## 검증
tests/theme-migration.test.mjs: 7개 legacy global 선택 × 전체 등록 게임, 게임별 override/alias/제외, 미등록 ID, 텍스트/글꼴 정책, TTR, 백업/rollback/stale/변조, 입력 오류, 실제 memory storage 읽기 전용. Node 및 브라우저 검증은 branch CI 결과로 별도 확인. 기존 전체 앱 CI/실기기 미검증.

## 후속
8단계 통합 AUTO 추천을 별도 dry-run에서 비교(기존 호환 pin의 명시/자동 출처 구분). 9단계 품질 및 성능 검수. FINAL 전까지 생산 host, 설정 UI, backup.js, IndexedDB/schema, 게임 파일 미수정. 기존 일반 백업은 uiKitPrefs/presentationPrefs를 portable settings에 포함하지 않으므로, 전환 시 별도 이행 백업 내보내기 및 복구 정책 확정 필요.

## 2026-12-04 실행 검증 갱신
GitHub Actions run 47322035607, commit bda4496: 실제 Node 22 ESM 테스트 4개 파일 모두 통과(2,068 + 2,365 + 301 + 694 = 5,428개 검사), lab.js 구문 통과. Chromium 테스트 성공: 갤러리 10개, 컴포넌트 OFF, 상태/말풍선, 전체 OFF, 갤러리 해제, 4폭×11설정 기하 44/44, 오류 0건. 스크린샷 artifact theme-lab-shots 업로드 성공. 44건 검사는 코드 기반 샘플 영역이며 실제 게임/실기기/RC1 전체 픽셀 품질/전체 앱 CI는 별도 미검증. 기존 데이터 실제 이행 및 main 병합 없음.
