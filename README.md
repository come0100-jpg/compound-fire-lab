# Compound Interest, Dividend & FIRE Lab — 복리·배당 재투자·FIRE 은퇴 자금 계산기 (유틸리티 17호)

초기 투자금·적립금·수익률로 복리 성장을 시뮬레이션하고(명목·세후·물가 반영 실질가치, 원금 대비 수익 비중, 연도별 SVG 차트·표), 배당 재투자(DRIP ON/OFF)를 비교하며 목표 월 배당금 달성 시점을 계산하고, 안전인출률(SWR, 4% 룰)로 FIRE 은퇴 자금과 Lean/Regular/Fat FIRE 구간·달성 나이·필요 월 저축액을 역산하는 무료 정적 웹앱(PWA)입니다. 시나리오 저장·비교, 공유 링크, CSV·요약 텍스트 복사, 1페이지 인쇄·PDF 리포트를 지원합니다. 모든 계산은 브라우저 안에서만 실행되며 입력값은 어디에도 전송되지 않습니다.

- 라이브: https://come0100-jpg.github.io/compound-fire-lab/
- 저장소: https://github.com/come0100-jpg/compound-fire-lab (공개, `main` 브랜치 `/(root)` GitHub Pages)
- 최종 자산 버전 `?v=20261230d`, Service Worker `cfr-v4`
- Python 교차 검산 스크립트: `verify_calculations.py` (**141/141 통과**), 결과 JSON: `evidence/verification-results.json`
- 라이브 JS–Python 대조: `window.CFR` 훅으로 복리 18케이스(180개 값) + 배당 14케이스(196개 값) + FIRE 14케이스(210개 값) = **586/586 일치** (증빙 입력 `evidence/live-compare-inputs.json`), 페이지 오류 `window.__cfrErrors` 0건, Service Worker 제어 확인

## 탭 구성

| # | 탭 | 해시 | 내용 |
|---|---|---|---|
| 01 | 복리 투자 | `#compound` | 초기 투자금, 적립 주기(매월/매년)·적립금, 투자 기간(1~60년), 연 예상 수익률(0~30%), 복리 주기(월/분기/연), 배당·이자 소득세율(한국 15.4% · 미국 15% · ISA 9% · 0% · 직접 입력), 물가상승률, 실질가치 표시 옵션 → **명목(세전) 자산·총 납입 원금·세후 수익·실질 가치(오늘 돈)**, 원금 대비 수익 비중, 세금, 연도별 성장 SVG 차트(명목 영역·원금 영역·실질가치 점선), 연도별 상세 표(납입 원금·명목 자산·세금·세후 자산·실질 가치) |
| 02 | 배당 재투자 (DRIP) | `#dividend` | 초기 투자금, 월 추가 적립금, 기간, 연 배당수익률, 연 배당 성장률, 주가 연 성장률, 배당세율, **목표 월 배당금** → **DRIP ON vs OFF** 비교(최종 포트폴리오, 누적 세후 배당/현금 배당, DRIP 효과), 마지막 해 연·월 세후 배당금, **목표 월 배당 달성 시점**(60년까지 탐색, 연·개월 보간), 최종 배당수익률, 연도별 포트폴리오 차트·배당 상세 표 |
| 03 | FIRE 은퇴 자금 | `#fire` | 현재 나이, 목표 은퇴 나이, 현재 투자 자산, 월 저축액, 연 예상 수익률, 물가상승률, 은퇴 후 월 생활비(오늘 가치), 안전인출률 프리셋(4%·3.5%·3.25%·3%)·직접 입력 → **FIRE 목표 자금(오늘 가치) = 연 생활비 ÷ SWR**, 은퇴 시점 명목 목표(물가 반영), 은퇴 시점 예상 자산(명목·실질), **Lean(70%)/Regular(100%)/Fat(150%) FIRE 커버리지 막대**, **현재 페이스 달성 나이**, 부족·여유액, **필요 월 저축액 역산**, 첫해 월 인출 가능액, 나이별 예상 자산 vs FIRE 목표 차트 |
| 04 | 리포트·비교 | `#report` | 세 계산기 결과 요약, 시나리오 저장(localStorage 최대 8개, 같은 이름 덮어쓰기)·불러오기·삭제, **저장 시나리오 비교표**(세후 자산·실질 가치·최종 월 세후 배당·목표 배당 달성·FIRE 나이·FIRE 목표), 빠른 예시 3종(안정 7%·보수 5%·고성장 9%), **공유 링크 복사**(입력값을 주소에 base64url로 — 서버 업로드 없음), 요약 텍스트 복사, CSV 복사, **1페이지 인쇄·PDF 저장**(`@media print`) |

해시 딥링크 `#compound` `#dividend` `#fire` `#report`, `?lang=ko` / `?lang=en`(기본 EN), `?cur=KRW` / `?cur=USD`(첫 방문 기본: 한국어 → ₩ KRW, English → $ USD), `?s=<base64url>` 공유 시나리오를 지원합니다. 통화는 표시 단위 전환이며 환율 환산은 하지 않습니다(전환 시 해당 통화 예시값을 불러옵니다).

## 계산식과 근거 (Python 독립 검산 141/141 통과)

모든 금액은 통화 기호만 다르고 같은 식을 씁니다. 세금은 기간 말 전체 수익(명목 자산 − 원금)에 선택한 단일 세율을 한 번 적용하는 단순 모델이고, 실질 가치 = 세후 자산 ÷ (1 + 물가)^연수 입니다.

### 1) 복리 투자
- 연 수익률 r, 연간 복리 횟수 m(월 12·분기 4·연 1) → 주기 이율 i = r ÷ m, 기간 수 N = m × 연수.
- 매 주기: `잔액 = 잔액 × (1 + i) + 적립금` (적립금은 그 주기 성장 뒤 주기 말에 더해짐 — 기말 적립).
  - 매월 적립: 주기당 `월 적립금 × (12 ÷ m)` (분기 주기면 3개월분, 연 주기면 12개월분).
  - 매년 적립: 각 해의 마지막 주기 말에 1회.
- 세금 = max(0, 명목 − 원금) × 세율, 세후 자산 = 명목 − 세금, 실질 가치 = 세후 자산 ÷ (1 + 물가)^연수.
- 검산 예: 10,000,000 · 적립 0 · 연 7% → 월 복리 **40,387,388** (10,000,000 × (1+0.07/12)^240), 분기 복리 **40,063,919**, 연 복리 **38,696,845**.
- 기본 KRW 예시(1,000만 · 월 50만 · 20년 · 7% · 월 복리 · 15.4% · 물가 2.5%): 명목 **300,850,718** · 원금 **130,000,000** · 세금 **26,311,011** · 세후 **274,539,708** · 실질 **167,543,606** — 라이브 화면과 일치.
- 경계값: 수익률 0% → 명목 = 원금·세금 0, 초기 0·적립 0 → 0, 세율 60%, 물가 0%/10%, 1년·1%, 기간 60년 상한, 수익률 30% 상한 확인.

### 2) 배당 재투자 (DRIP)
- y년차 배당수익률 `y_y = y0 × (1 + 배당성장)^(y−1) ÷ (1 + 주가성장)^(y−1)`.
- `배당금 = 연초 포트폴리오 가치 × y_y`, `세후 배당금 = 배당금 × (1 − 배당세율)`.
- 연말: `포트폴리오(ON) = 가치 × (1 + 주가성장) + 세후 배당금 + 12 × 월 적립금`, `포트폴리오(OFF) = 가치 × (1 + 주가성장) + 12 × 월 적립금` (배당은 현금으로 누적).
- 목표 월 배당 달성: 60년까지 시뮬레이션한 ON 기준 월 세후 배당금이 처음 목표 이상이 되는 해를 찾고, 직전 해와의 사이를 선형 보간해 개월을 구합니다.
- 검산 예: 10,000,000 · 수익률 4% · 성장 0 · 세금 0 · DRIP ON 10년 → 10,000,000 × 1.04^10 = **14,802,443**, DRIP OFF **10,000,000**, DRIP 효과 **4,802,443**; 목표 월 50,000원은 12년차(약 11년 4개월 후)에 달성.
- 기본 KRW 예시(1,000만 · 월 50만 · 20년 · 배당 3.5% · 배당성장 5% · 주가성장 5% · 15.4% · 목표 월 100만): 마지막 해 세후 배당 **8,602,690/년 (월 716,891)** · DRIP ON **319,662,611** · OFF **224,928,702** · DRIP 효과 **94,733,909** · 누적 세후 배당 **70,542,770** · 목표 월 100만 원 달성 **23년 7개월 후** — 라이브 화면과 일치.
- 경계값: 배당수익률 0%, 주가성장 −20%, 배당·주가 모두 −20%, 목표 0(목표 미설정), 60년 내 미달성, 1년차 이내 달성.

### 3) FIRE
- 목표 자금(오늘 가치) = 월 생활비 × 12 ÷ SWR. 은퇴 나이 시점 명목 목표 = 목표 × (1 + 물가)^n (n = 은퇴 나이 − 현재 나이).
- 예상 자산: `B_k = B_{k−1} × (1 + r) + 12 × 월 저축액` (연말 적립).
- 현재 페이스 달성 나이: `B_k ≥ 목표 × (1 + 물가)^k` 를 처음 만족하는 k (0~80년, 최대 80세).
- 부족 시 필요 월 저축액: `(명목 목표 − 현재 자산 × (1 + r)^n) ÷ (12 × ((1 + r)^n − 1) ÷ r)` (r = 0이면 `÷ (12 × n)`).
- Lean/Regular/Fat FIRE = 명목 목표의 0.7배 / 1.0배 / 1.5배, 커버리지 = 예상 자산 ÷ 각 목표.
- 기본 KRW 예시(35세 → 55세 · 자산 3,000만 · 월 100만 · 7% · 물가 2.5% · 월 생활비 250만 · SWR 4%): 목표 **750,000,000** · 은퇴 시점 명목 목표 **1,228,962,330** · 예상 자산 **608,036,442**(오늘 가치 371,066,973) · 부족 **−620,925,888** · 현재 페이스 달성 나이 **68세** · 필요 월 저축 **2,262,183**(지금보다 1,262,183 더) — 라이브 화면과 일치.
- 경계값: r = 0, 물가 0, 목표 0(이미 달성), 자산 0·저축 0·수익률 0(80년 내 미달성), 자산 10억(이미 달성), SWR 3%·3.5%·12%, 나이·은퇴 나이·SWR 클램프.

## 제휴·통계·검색
- **알리익스프레스 트래킹 ID `utility-compound-fire-gear`** (포털 Manage tracking IDs → Create tracking ID, 전체 23개). Link Generator **Ship to: Korea + United States** 경고 없음, 5종 모두 `curl -sI` 302 → 올바른 item ID + `aff_fsk` + `aff_platform=portals-tool` 확인. `rel="sponsored nofollow noopener"` + EN/KR 고지문, `affiliate_click`에 `affiliate_tracking_id: utility-compound-fire-gear`:
  1. HP 12c 재무용 금융 계산기 — 3256812829227664 — https://s.click.aliexpress.com/e/_c3uD0U0s — **라이브 `#gear-1` 클릭 → 새 탭 `ko.aliexpress.com/item/1005013015542416.html?...aff_fsk=_c3uD0U0s&aff_platform=portals-tool` 확인 (₩106,000, 배송 Siheung-si KR)**
  2. 회계 장부 노트 8.5×6 (스프링 수입지출 기록장) — 3256813178984953 — https://s.click.aliexpress.com/e/_c3u24bMU
  3. 높이 6단계 조절 알루미늄 노트북 거치대 (8~16인치) — 3256806677547637 — https://s.click.aliexpress.com/e/_c3bhFS3Q
  4. 대형 PU 가죽 책상 매트·데스크 패드 — 3256806895971294 — https://s.click.aliexpress.com/e/_c3y18OMC
  5. 48개월 스프링 월간 가계부·예산 플래너 노트 — 3256812572320768 — https://s.click.aliexpress.com/e/_c4eOHQak
- **GA4 `G-DNGVSZ3SN9`**: 페이지 전 `<head>` 상단(privacy/terms/contact 포함). 이벤트 `cf_calculate`, `cf_input`, `cf_example`, `dv_calculate`, `dv_input`, `dv_example`, `fire_calculate`, `fire_input`, `fire_swr_preset`, `fire_example`, `scenario_save/load/delete`, `example_scenario`, `share_copy`, `copy_summary_text`, `copy_csv`, `copy_result`, `print_report`, `tab_switch`, `lang_switch`, `theme_switch`, `cur_switch`, `affiliate_click`, `gumroad_click`
- **Search Console**(come0100@gmail.com): 속성 `https://come0100-jpg.github.io/compound-fire-lab/` 추가 → **소유권 자동 확인**(HTML 태그·Google 애널리틱스) → `sitemap.xml` 제출(첫 수집 “가져올 수 없음” 0페이지 — 기존 11~16호와 같은 패턴) → 홈 URL **색인 생성 요청 완료**(“우선순위 크롤링 대기열에 추가되었습니다”). 증빙 `evidence/11~13-search-console-*.png`
- **상호 링크**: 17호 푸터에 Gumroad 스토어(대표 상품 5종+전체 보기), 영문·네이버 블로그, YouTube `@EverydaySmartLivingKorea`, 기존 16곳 유틸리티 사이트 링크. **기존 16곳 푸터에 17호 링크 추가·푸시·라이브 HTML 확인 완료**:
  everyday-smart-tools `e2678fd` · creator-text-tools `49b2a77` · quick-file-converter `551cf25` · marathon-pace-lab `a5832d6` · qr-share-kit `1ae0e47` · global-size-unit-converter `8adb64f` · runlog-shoe-mileage `7ba6581` · global-trip-cost-planner `39b3db7` · kr-benefit-calculator `657e48d` · pay-loan-lab `baf0f1d` · calorie-fasting-lab `8a44b13` · subscription-audit-lab `35ae9ab` · timezone-business-day-lab `cee1813` · fuel-ev-commute-lab `6b076bb` · rent-vs-buy-lab `82bf84a` · air-fryer-oven-lab `b180b90`

## 검증 중 확인한 내용
- Python 검산 스크립트 첫 실행에서 손으로 적어 둔 참고값 2개(월·분기 복리 20년 값)가 잘못돼 있어(40,387,344 → 실제 40,387,388 등) 화면 예시 문구와 함께 정정했습니다.
- 예시 시나리오 이름에 버튼 라벨의 “＋ ” 접두어가 붙던 문제를 저장 시 제거하도록 수정했습니다.
- 1페이지 인쇄 리포트에서 좁은 열의 금액이 줄바꿈되던 문제를 인쇄 전용 CSS(3열 고정·금액 nowrap)로 정리했습니다.
- 390px 미리보기용 임시 페이지(추가 `3447d72` → 선택자 수정 `3230f4a`)는 증빙 캡처 후 저장소에서 제거(`7576d89`)했고 라이브 404를 확인했습니다.

## 파일
- `index.html`, `style.css`, `app.js`, `manifest.webmanifest`, `sw.js`(`cfr-v4`), `icon-192.png`, `icon-512.png`(PIL 직접 생성: 딥 네이비→에메랄드 그라데이션 + 상승 막대·화살표·코인)
- `privacy.html`, `terms.html`, `contact.html`(KR/EN, come0100@gmail.com), `robots.txt`, `sitemap.xml`, `.nojekyll`
- `verify_calculations.py`, `evidence/verification-results.json`, `evidence/live-compare-inputs.json`, `evidence/print-report-sample-ko.pdf`, `evidence/01~14-*.png`
- 기록: `유틸리티사이트-복리배당FIRE/배포·수익화-기록-2026-12-30.md`, 증빙 `유틸리티사이트-복리배당FIRE/배포증빙-2026-12-30/`
