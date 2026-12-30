/* =====================================================================
 * Compound Interest, Dividend & FIRE Lab — app.js
 *   #compound  Compound interest simulator (nominal · after-tax · real)
 *   #dividend  Dividend reinvestment (DRIP) ON vs OFF + target monthly dividend
 *   #fire      FIRE number, Lean / Regular / Fat tiers, projected FIRE age
 *   #report    Scenario summary, saved scenarios, share link, CSV, 1-page print
 * Static, no server. Everything runs in the browser; inputs stay in localStorage.
 * ===================================================================== */
(function () {
  'use strict';

  /* =====================================================================
   * 1. Constants
   * ===================================================================== */

  var TAB_IDS = ['compound', 'dividend', 'fire', 'report'];
  var DEFAULT_LANG = 'en';
  var STORE_LANG = 'cfr-lang';
  var STORE_THEME = 'cfr-theme';
  var STORE_CUR = 'cfr-cur';
  var STORE_CF = 'cfr-cf';
  var STORE_DV = 'cfr-dv';
  var STORE_FI = 'cfr-fi';
  var STORE_SC = 'cfr-scenarios';
  var AFFILIATE_TRACKING_ID = 'utility-compound-fire-gear';
  var PAGE_URL = 'https://come0100-jpg.github.io/compound-fire-lab/';
  var MAX_SCENARIOS = 8;
  var ACHIEVE_HORIZON = 60;

  function DEFAULTS_KRW() {
    return {
      cf: { initial: 10000000, contrib: 500000, contribFreq: 'monthly', years: 20, rate: 7, comp: 12, taxSel: '15.4', taxCustom: 15.4, infl: 2.5, real: true },
      dv: { initial: 10000000, monthly: 500000, years: 20, yieldPct: 3.5, divGrowth: 5, priceGrowth: 5, taxSel: '15.4', taxCustom: 15.4, target: 1000000 },
      fi: { age: 35, retire: 55, assets: 30000000, monthly: 1000000, rate: 7, infl: 2.5, expense: 2500000, swr: 4 }
    };
  }
  function DEFAULTS_USD() {
    return {
      cf: { initial: 10000, contrib: 500, contribFreq: 'monthly', years: 20, rate: 7, comp: 12, taxSel: '15', taxCustom: 15, infl: 2.5, real: true },
      dv: { initial: 10000, monthly: 500, years: 20, yieldPct: 3.5, divGrowth: 5, priceGrowth: 5, taxSel: '15', taxCustom: 15, target: 1000 },
      fi: { age: 35, retire: 55, assets: 30000, monthly: 1000, rate: 7, infl: 2.5, expense: 2500, swr: 4 }
    };
  }
  function defaultsFor(cur) { return cur === 'USD' ? DEFAULTS_USD() : DEFAULTS_KRW(); }

  /* =====================================================================
   * 2. Strings (EN / KR)
   * ===================================================================== */

  var STR = {
    skipLink: ['Skip to content', '본문으로 건너뛰기'],
    brand: ['Compound & FIRE Lab', '복리·배당·FIRE 랩'],
    brandTag: ['Compound · DRIP · FIRE', '복리 · 배당재투자 · 파이어'],
    themeDark: ['Dark', '다크'],
    themeLight: ['Light', '라이트'],
    curKRW: ['₩ KRW', '₩ 원'],
    curUSD: ['$ USD', '$ 달러'],
    heroKicker: ['Compound growth · Dividend reinvestment · Financial independence', '복리 성장 · 배당 재투자 · 경제적 자유'],
    heroTitle: ['See what your money becomes — compounding, dividends reinvested, and the number you need to retire.', '내 돈이 얼마가 될지 — 복리, 배당 재투자, 그리고 은퇴에 필요한 숫자까지.'],
    heroSub: ['Run a compound interest simulation with tax and inflation, check how reinvested dividends (DRIP) grow your income and when you reach a target monthly dividend, and find your FIRE number with a safe withdrawal rate. Save scenarios, compare them side by side, and print a one-page report.', '세금과 물가를 반영한 복리 시뮬레이션, 배당 재투자(DRIP)로 배당금이 어떻게 늘고 목표 월 배당금을 언제 달성하는지, 안전인출률(SWR)로 계산한 나의 FIRE 목표 자금을 확인해 보세요. 시나리오를 저장해 나란히 비교하고 1페이지 리포트로 인쇄할 수 있습니다.'],
    heroChip1: ['Compound growth · tax · inflation', '복리 성장 · 세금 · 물가'],
    heroChip2: ['DRIP ON vs OFF · target monthly dividend', 'DRIP ON/OFF 비교 · 목표 월 배당'],
    heroChip3: ['FIRE number · Lean / Regular / Fat', 'FIRE 목표액 · Lean/Regular/Fat'],
    heroChip4: ['Scenario comparison · 1-page PDF', '시나리오 비교 · 1페이지 PDF'],
    heroNotice: ['For education and planning only. Returns, dividends and inflation are assumptions you enter — not guarantees. Tax is a simplified single rate on total gains, and nothing here is investment, tax or legal advice.', '교육·계획 참고용입니다. 수익률·배당·물가상승률은 이용자가 입력한 가정이며 보장이 아닙니다. 세금은 전체 수익에 단일 세율을 적용한 단순 모델이고, 이 화면의 내용은 투자·세무·법률 자문이 아닙니다.'],

    tabCompound: ['Compound interest', '복리 투자'],
    tabCompoundSub: ['Growth · tax · inflation', '성장 · 세금 · 물가'],
    tabDividend: ['Dividend (DRIP)', '배당 재투자 (DRIP)'],
    tabDividendSub: ['Reinvest ON vs OFF · target income', '재투자 ON/OFF · 목표 배당'],
    tabFire: ['FIRE number', 'FIRE 은퇴 자금'],
    tabFireSub: ['4% rule · Lean / Regular / Fat', '4% 룰 · Lean/Regular/Fat'],
    tabReport: ['Report & compare', '리포트·비교'],
    tabReportSub: ['Scenarios · share · CSV · PDF', '시나리오 · 공유 · CSV · PDF'],

    /* ---- Common ---- */
    curLineLabel: ['Currency', '통화'],
    curLineNote: ['— display unit only; no exchange-rate conversion.', '— 표시 단위일 뿐, 환율 환산은 하지 않습니다.'],
    resultBadge: ['RESULT', '결과'],
    exampleBtn: ['Load example', '예시 불러오기'],
    saveScenarioBtn: ['＋ Save as scenario', '＋ 시나리오로 저장'],
    saveScenarioBtn2: ['Save current calculations', '현재 계산 저장'],
    copyResultBtn: ['Copy result', '결과 복사'],
    copyResultToast: ['Copied to clipboard.', '클립보드에 복사했습니다.'],
    copyFailMsg: ['Copy failed — select and copy manually.', '복사에 실패했습니다. 직접 선택해 복사해 주세요.'],
    exampleToast: ['Example values loaded.', '예시 값을 불러왔습니다.'],
    curToast: ['Switched to {cur} and loaded the example values for that currency.', '{cur} 통화로 바꾸고 해당 통화 예시 값을 불러왔습니다.'],
    taxKR: ['Korea 15.4% (income tax + local)', '한국 15.4% (소득세 + 지방세)'],
    taxUS: ['United States 15%', '미국 15%'],
    taxKR9: ['Korea 9% (e.g. ISA)', '한국 9% (ISA 등)'],
    taxZero: ['0% (tax-free)', '0% (비과세)'],
    taxCustom: ['Custom…', '직접 입력…'],
    taxCustomLabel: ['Custom tax rate (%)', '직접 입력 세율 (%)'],
    thYear: ['Year', '연차'],

    /* ---- Compound ---- */
    cfTitle: ['Compound interest simulator', '복리 투자 시뮬레이터'],
    cfLead: ['Enter your starting amount, how much you add, for how long, and an expected annual return. The result shows the nominal, after-tax and inflation-adjusted (real) value, how much of it is your own money versus growth, and a year-by-year chart and table.', '초기 투자금, 적립 금액, 투자 기간, 예상 연 수익률을 입력하세요. 명목 가치·세후 가치·물가를 반영한 실질 가치와 원금 대비 수익 비중, 연도별 성장 차트와 상세 표를 보여 줍니다.'],
    cfInputTitle: ['Investment and assumptions', '투자 조건 입력'],
    cfInitialLabel: ['Initial investment', '초기 투자금'],
    cfFreqLabel: ['Contribution schedule', '적립 주기'],
    cfFreqMonthly: ['Monthly', '매월'],
    cfFreqAnnual: ['Annual (once a year)', '매년 (연 1회)'],
    cfContribLabel: ['Contribution amount', '적립 금액'],
    cfContribHint: ['Each contribution is added at the end of its compounding period (a month, a quarter or a year) and starts earning from the next period.', '적립금은 복리 주기(월·분기·연)가 끝나는 시점에 더해지고, 다음 주기부터 수익이 붙습니다.'],
    cfYearsLabel: ['Investment period (years)', '투자 기간 (년)'],
    cfRateLabel: ['Expected annual return (%)', '연 예상 수익률 (%)'],
    cfCompLabel: ['Compounding frequency', '복리 주기'],
    cfCompMonthly: ['Monthly', '월 복리'],
    cfCompQuarterly: ['Quarterly', '분기 복리'],
    cfCompAnnual: ['Annual', '연 복리'],
    cfCompHint: ['Interest is credited at this rate ÷ periods per year (7% annually = 0.5833% a month when compounded monthly). More frequent compounding grows a little faster.', '연 수익률을 연간 복리 횟수로 나눈 이율이 붙습니다(연 7% · 월 복리 = 월 0.5833%). 복리 주기가 짧을수록 조금 더 빨리 늘어납니다.'],
    cfTaxLabel: ['Dividend / interest tax', '배당·이자 소득세율'],
    cfInflLabel: ['Inflation rate (%)', '물가상승률 (%)'],
    cfRealLabel: ["Show real value (after-tax result converted to today's money by inflation)", '실질가치 표시 (세후 결과를 물가로 오늘 가치로 환산)'],
    cfResultTitle: ['After-tax final wealth', '세후 최종 자산'],
    cfOutAfterTaxLabel: ['After-tax value at the end', '기간 말 세후 자산'],
    cfOutGrossLabel: ['Nominal value (before tax)', '명목 자산 (세전)'],
    cfOutPrincipalLabel: ['Total money invested', '총 납입 원금'],
    cfOutGainLabel: ['After-tax gain', '세후 수익'],
    cfOutRealLabel: ["Real value (today's money)", '실질 가치 (오늘 가치)'],
    cfBdInitial: ['Initial investment', '초기 투자금'],
    cfBdContrib: ['Contributions', '적립'],
    cfBdPrincipal: ['Total invested (principal)', '총 납입 원금'],
    cfBdGain: ['Growth before tax', '세전 수익'],
    cfBdTax: ['Tax', '세금'],
    cfBdRatio: ['Principal vs growth', '원금 대비 수익 비중'],
    cfBdAfterTax: ['After-tax value', '세후 자산'],
    cfOutNote: ['Tax is applied once at the end on total gains (nominal value − principal) at the rate you choose. Real value divides the after-tax value by (1 + inflation)^years.', '세금은 기간 말에 전체 수익(명목 자산 − 원금)에 선택한 세율을 한 번만 적용합니다. 실질 가치는 세후 자산을 (1 + 물가)^연수로 나눈 값입니다.'],
    cfResNote: ['Model: the balance grows by return ÷ compounding periods each period, and each contribution is added at the end of the period after that growth. Example: 10,000,000 at 7% compounded monthly for 20 years becomes 10,000,000 × (1 + 0.07 ÷ 12)^240 ≈ 40,387,388 before tax. Actual investment returns vary and can be negative; this is an illustration, not a forecast.', '계산 모델: 매 주기마다 잔액이 (연 수익률 ÷ 연간 복리 횟수)만큼 늘고, 적립금은 그 성장 뒤 주기 말에 더해집니다. 예: 1,000만 원을 연 7%·월 복리로 20년 두면 세전 10,000,000 × (1 + 0.07 ÷ 12)^240 ≈ 40,387,388원이 됩니다. 실제 수익률은 변동하며 손실이 날 수도 있는 예시일 뿐 예측이 아닙니다.'],
    cfChartTitle: ['Growth by year — principal, total and real value', '연도별 성장 — 원금·명목 자산·실질 가치'],
    cfChartSub: ['Teal area: nominal value before tax · blue area: money you put in · dashed line: after-tax value in today\'s money.', '청록 영역: 세전 명목 자산 · 파랑 영역: 납입 원금 · 점선: 세후 가치를 오늘 돈으로 환산한 실질 가치.'],
    cfLegendGross: ['Nominal value (pre-tax)', '명목 자산 (세전)'],
    cfLegendPrincipal: ['Principal invested', '납입 원금'],
    cfLegendReal: ["Real value (after tax, today's money)", '실질 가치 (세후·오늘 돈)'],
    cfTableTitle: ['Year-by-year table', '연도별 상세 표'],
    thPrincipal: ['Money invested', '납입 원금'],
    thGross: ['Nominal value', '명목 자산'],
    thTax: ['Tax', '세금'],
    thAfterTax: ['After-tax value', '세후 자산'],
    thReal: ["Real value (today's money)", '실질 가치 (오늘 돈)'],
    cfStatusTpl: ['Nominal {gross} · tax {tax}', '명목 {gross} · 세금 {tax}'],
    cfGrossSubTpl: ['before tax · {x}× the money invested', '세전 · 원금의 {x}배'],
    cfPrincipalSub: ['initial + contributions', '초기 투자 + 적립'],
    cfGainSubTpl: ['after {rate}% tax on gains', '수익에 {rate}% 세금 반영'],
    cfRealSubTpl: ['inflation {inf}% for {years} years', '물가 {inf}% · {years}년 환산'],
    cfBdContribTpl: ['Monthly {amt} × {years} years', '월 {amt} × {years}년'],
    cfBdContribAnnualTpl: ['Annual {amt} × {years} years', '연 {amt} × {years}년'],
    cfBdTaxTpl: ['{amt} ({rate}%)', '{amt} ({rate}%)'],
    cfBdRatioTpl: ['{p}% principal · {g}% growth', '원금 {p}% · 수익 {g}%'],

    /* ---- Dividend ---- */
    dvTitle: ['Dividend reinvestment (DRIP) calculator', '배당 재투자(DRIP) 계산기'],
    dvLead: ['Enter your portfolio, how much you add, the annual dividend yield, and how fast dividends and the share price grow. Compare reinvesting every dividend (DRIP ON) with taking the cash (DRIP OFF), see your after-tax dividend each month, and find when you reach a target monthly dividend.', '포트폴리오, 추가 적립금, 연 배당수익률, 배당 성장률과 주가 성장률을 입력하세요. 배당금을 다시 투자하는 경우(DRIP ON)와 현금으로 받는 경우(DRIP OFF)를 비교하고, 세후 월 배당금이 목표에 언제 도달하는지 계산합니다.'],
    dvInputTitle: ['Portfolio and dividend assumptions', '포트폴리오·배당 조건'],
    dvInitialLabel: ['Initial investment', '초기 투자금'],
    dvMonthlyLabel: ['Monthly contribution', '월 추가 적립금'],
    dvYearsLabel: ['Period (years)', '기간 (년)'],
    dvYieldLabel: ['Dividend yield (%)', '연 배당수익률 (%)'],
    dvDgLabel: ['Dividend growth (%)', '연 배당 성장률 (%)'],
    dvPgLabel: ['Share price growth (%)', '주가 연 성장률 (%)'],
    dvTaxLabel: ['Dividend tax (%)', '배당세율 (%)'],
    dvTargetLabel: ['Target monthly dividend (after tax)', '목표 월 배당금 (세후)'],
    dvTargetHint: ['For example ₩1,000,000 a month in Korea, or $1,000 a month in the US. We report the year (and month) when the reinvested portfolio\'s after-tax dividend first covers it.', '예: 한국은 월 100만 원, 미국은 월 $1,000. 배당을 재투자한 포트폴리오의 세후 배당금이 처음으로 목표를 넘는 시점(년·개월)을 알려 줍니다.'],
    dvResultTitle: ['After-tax dividend at the end of the period (DRIP ON)', '기간 말 세후 배당금 (DRIP ON 기준)'],
    dvOutAnnualLabel: ['Annual after-tax dividend in the final year', '마지막 해 연 세후 배당금'],
    dvOutMonthlyLabel: ['Final year monthly dividend (after tax)', '마지막 해 월 세후 배당금'],
    dvOutAchieveLabel: ['Target monthly dividend reached', '목표 월 배당금 달성 시점'],
    dvOutPortOnLabel: ['Final portfolio (DRIP ON)', '최종 포트폴리오 (DRIP ON)'],
    dvOutDripLabel: ['DRIP advantage (ON − OFF)', 'DRIP 효과 (ON − OFF)'],
    dvOnHead: ['DRIP ON — reinvest dividends', 'DRIP ON — 배당 재투자'],
    dvOnValueLabel: ['Final portfolio value', '최종 포트폴리오 가치'],
    dvOffHead: ['DRIP OFF — take cash', 'DRIP OFF — 현금으로 수령'],
    dvOffValueLabel: ['Final portfolio value', '최종 포트폴리오 가치'],
    dvBdInitial: ['Initial investment', '초기 투자금'],
    dvBdContrib: ['Total added contributions', '추가 적립 합계'],
    dvBdY0: ['Starting dividend yield', '시작 배당수익률'],
    dvBdYfinal: ['Yield in the final year', '마지막 해 배당수익률'],
    dvBdGross: ['Final year dividend (before tax)', '마지막 해 배당금 (세전)'],
    dvBdTax: ['Tax on it', '배당 세금'],
    dvBdNet: ['Final year after-tax dividend', '마지막 해 세후 배당금'],
    dvOutNote: ["Each year: dividend = portfolio value at the start of the year × that year's yield, where the yield changes by (1 + dividend growth) ÷ (1 + share price growth) per year. Dividends are taxed at the rate you choose. With DRIP ON the after-tax dividend is reinvested at the year end; with DRIP OFF it is paid out as cash. Monthly contributions are added at each year end.", '매년 배당금 = 연초 포트폴리오 가치 × 그해 배당수익률이며, 배당수익률은 해마다 (1 + 배당 성장률) ÷ (1 + 주가 성장률)배로 바뀝니다. 배당금에는 선택한 세율이 적용됩니다. DRIP ON이면 세후 배당금을 연말에 재투자하고, DRIP OFF면 현금으로 받습니다. 월 적립금은 매년 말에 더해집니다.'],
    dvResNote: ['Dividends are not guaranteed and share prices can fall. This model assumes a steady yield, steady dividend growth and steady share-price growth every year; real companies cut, pause or raise dividends and prices move up and down. For education only — not investment advice.', '배당금은 보장되지 않으며 주가는 하락할 수 있습니다. 이 모델은 매년 일정한 배당수익률·배당 성장률·주가 성장률을 가정합니다. 실제 기업은 배당을 줄이거나 중단·증액하고 주가는 오르내립니다. 교육용이며 투자 자문이 아닙니다.'],
    dvChartTitle: ['Portfolio value by year — DRIP ON vs OFF', '연도별 포트폴리오 가치 — DRIP ON vs OFF'],
    dvChartSub: ['Teal: dividends reinvested · gold: dividends taken as cash (not reinvested).', '청록: 배당 재투자 · 금색: 배당을 현금으로 수령(재투자 안 함).'],
    dvLegendOn: ['DRIP ON — portfolio value', 'DRIP ON — 포트폴리오 가치'],
    dvLegendOff: ['DRIP OFF — portfolio value', 'DRIP OFF — 포트폴리오 가치'],
    dvTableTitle: ['Year-by-year dividends (DRIP ON)', '연도별 배당 상세 (DRIP ON)'],
    dvThYield: ['Yield', '배당수익률'],
    dvThOnValue: ['DRIP ON value', 'DRIP ON 가치'],
    dvThGross: ['Dividend (pre-tax)', '배당금 (세전)'],
    dvThNet: ['Dividend (after tax)', '배당금 (세후)'],
    dvThMonthly: ['Monthly (after tax)', '월 환산 (세후)'],
    dvThOffValue: ['DRIP OFF value', 'DRIP OFF 가치'],
    dvStatusTpl: ['Monthly {m} · pre-tax {g}/yr', '월 {m} · 세전 연 {g}'],
    dvMonthlySubTpl: ['pre-tax {g}', '세전 {g}'],
    dvPortOnSubTpl: ['DRIP OFF {off}', 'DRIP OFF {off}'],
    dvDripSub: ['extra portfolio value', '최종 가치 차이'],
    dvOnCumTpl: ['Total after-tax dividends {amt}', '누적 세후 배당 {amt}'],
    dvOffCumTpl: ['Cash dividends received {amt}', '받은 배당 현금 {amt}'],
    dvAchieveWithin1: ['Within year 1', '1년 이내'],
    dvAchieveTpl: ['{y} yr {m} mo from now', '{y}년 {m}개월 후'],
    dvAchieveSubTpl: ['Year {y} · {m}/mo after tax', '{y}년차 · 월 세후 배당 {m}'],
    dvAchieveNone: ['Not within 60 years', '60년 내 미달성'],
    dvAchieveNoneSubTpl: ['last year {m}/mo · target {t}', '60년차 {m}/월 · 목표 {t}'],
    dvAchieveNoTarget: ['Set a target', '목표 미설정'],
    dvBdContribTpl: ['Monthly {amt} × {years} years = {total}', '월 {amt} × {years}년 = {total}'],
    dvBdY0Tpl: ['{y}% a year', '연 {y}%'],
    dvBdYfinalTpl: ['{y}% (dividends {dg}% vs price {pg}%)', '연 {y}% (배당 {dg}% vs 주가 {pg}%)'],
    dvBdGrossTpl: ['{g} / yr', '{g} / 년'],
    dvBdNetTpl: ['{n} / yr', '{n} / 년'],

    /* ---- FIRE ---- */
    fiTitle: ['FIRE (financial independence) calculator', 'FIRE(경제적 자유) 은퇴 자금 계산기'],
    fiLead: ['Your FIRE number is the retirement monthly expenses × 12 ÷ safe withdrawal rate. Enter your age, assets, savings and expenses to see your target, the Lean / Regular / Fat FIRE bands, the age you reach it at your current pace, and — if you are short — how much you would need to save each month.', 'FIRE 목표 자금은 은퇴 후 월 생활비 × 12 ÷ 안전인출률입니다. 현재 나이·자산·저축액·생활비를 입력하면 목표 금액, Lean/Regular/Fat FIRE 구간, 현재 페이스로 달성할 나이, 부족할 경우 필요한 월 저축액을 보여 줍니다.'],
    fiInputTitle: ['Your numbers', '내 조건 입력'],
    fiAgeLabel: ['Current age', '현재 나이'],
    fiRetireLabel: ['Target retirement age', '목표 은퇴 나이'],
    fiAssetsLabel: ['Current invested assets', '현재 투자 자산'],
    fiMonthlyLabel: ['Monthly savings', '월 저축액'],
    fiRateLabel: ['Expected annual return (%)', '연 예상 수익률 (%)'],
    fiInflLabel: ['Inflation (%)', '물가상승률 (%)'],
    fiExpenseLabel: ["Retirement monthly living expenses (today's money)", '은퇴 후 월 생활비 (오늘 가치)'],
    fiSwrLabel: ['Safe withdrawal rate (SWR, % a year)', '안전인출률 (SWR, 연 %)'],
    fiSwrInputLabel: ['SWR used (%)', '적용 안전인출률 (%)'],
    fiSwrHint: ['The 4% rule (Trinity study) says withdrawing 4% of the portfolio in the first year, adjusted for inflation, historically lasted 30 years. Many people use 3–3.5% for a longer retirement or extra safety. A lower SWR means a larger target.', '4% 룰(트리니티 연구)은 첫해에 포트폴리오의 4%를 인출하고 이후 물가에 맞춰 늘리면 역사적으로 30년을 버텼다는 결과입니다. 더 긴 은퇴나 안전을 위해 3~3.5%를 쓰기도 합니다. SWR이 낮을수록 목표 금액은 커집니다.'],
    fiResultTitle: ['Your FIRE number', '나의 FIRE 목표 자금'],
    fiOutTargetLabel: ["FIRE target — in today's money", 'FIRE 목표 자금 — 오늘 가치'],
    fiOutProjLabel: ['Projected assets at retirement age', '은퇴 시점 예상 자산'],
    fiOutFireAgeLabel: ['FIRE age at this pace', '현재 페이스 달성 나이'],
    fiOutGapLabel: ['Surplus at target retirement', '목표 은퇴 시점 여유액'],
    fiOutReqLabel: ['Monthly savings needed', '필요한 월 저축액'],
    fiTierLean: ['Lean FIRE', 'Lean FIRE (70%)'],
    fiTierRegular: ['Regular FIRE', 'Regular FIRE (100%)'],
    fiTierFat: ['Fat FIRE', 'Fat FIRE (150%)'],
    fiTierNote: ["Bars show how much of each band's target (at your retirement age, in future money) your projected assets cover at your target retirement age. Lean = 70% of your expenses, Regular = 100%, Fat = 150%.", '막대는 목표 은퇴 나이 시점의 예상 자산이 각 구간의 목표(은퇴 시점 화폐 가치)를 얼마나 채우는지 보여 줍니다. Lean = 생활비의 70%, Regular = 100%, Fat = 150%.'],
    fiBdAssets: ['Current assets', '현재 자산'],
    fiBdYears: ['Years to target retirement', '목표 은퇴까지 남은 기간'],
    fiBdContributed: ['Savings added until retirement age', '은퇴까지 추가 저축 합계'],
    fiBdTargetNom: ['Target at retirement age (future money)', '은퇴 시점 목표 (미래 화폐 가치)'],
    fiBdProj: ['Projected assets at retirement age (future money)', '은퇴 시점 예상 자산 (미래 화폐 가치)'],
    fiBdWithdraw: ['First-year monthly withdrawal at that portfolio', '그 포트폴리오에서 첫해 월 인출 가능액'],
    fiBdFinal: ['Outlook', '전망'],
    fiResNote: ["Projection: assets grow at the expected return and each year's 12 × monthly savings are added at the year end. The FIRE target rises with inflation every year, so the target at a later age is larger. The safe withdrawal rate is a planning rule of thumb, not a guarantee — sequence of returns, taxes, health costs and pension income (such as the Korean National Pension or US Social Security) are not modeled and can change the answer.", '계산 모델: 자산은 연 예상 수익률로 늘고, 매년 말에 월 저축액 × 12가 더해집니다. FIRE 목표는 해마다 물가만큼 오르므로 나중 나이의 목표는 더 큽니다. 안전인출률은 경험적 기준일 뿐 보장이 아니며, 수익률 순서·세금·의료비·연금(국민연금 등)은 반영하지 않아 결과가 달라질 수 있습니다.'],
    fiChartTitle: ['Projected assets vs FIRE target by age', '나이별 예상 자산 vs FIRE 목표'],
    fiChartSub: ['Teal: projected portfolio in future money · gold dashed: FIRE target growing with inflation.', '청록: 미래 화폐 가치 기준 예상 자산 · 금색 점선: 물가에 따라 오르는 FIRE 목표.'],
    fiLegendProj: ['Projected assets', '예상 자산'],
    fiLegendTarget: ['FIRE target (inflation-adjusted)', 'FIRE 목표 (물가 반영)'],
    fiStatusTpl: ['At age {age} — future money {amt}', '{age}세 은퇴 시점 명목 목표 {amt}'],
    fiOutRealLabel: ["Real value (today's money)", '실질 가치 (오늘의 가치)'],
    fiProjSubTpl: ["today's money {amt}", '오늘 가치 {amt}'],
    fiFireAgeTpl: ['Age {age}', '{age}세'],
    fiFireAgeSubTpl: ['{k} years from now', '지금부터 {k}년 후'],
    fiFireAgeNow: ['Already reached', '이미 달성'],
    fiFireAgeNone: ['Not within 80 years', '80년 내 미달성'],
    fiGapShort: ['Shortfall at target retirement', '목표 은퇴 시점 부족액'],
    fiGapSurplus: ['Surplus at target retirement', '목표 은퇴 시점 여유액'],
    fiGapSubTpl: ['at age {age}', '{age}세 기준'],
    fiReqSubEnough: ['Current savings are enough', '현재 월 저축으로 충분'],
    fiReqSubTpl: ['{extra} more than now', '현재 월 저축보다 {extra} 더 필요'],
    fiTierCoverTpl: ['Covers {pct}%', '커버 {pct}%'],
    fiTierDone: ['Covered ✓', '달성 ✓'],
    fiBdYearsTpl: ['{n} years ({a} → {b})', '{n}년 ({a}세 → {b}세)'],
    fiBdSaveTpl: ['{amt}/mo × {n} yr = {total}', '월 {amt} × {n}년 = {total}'],
    fiBdWithdrawTpl: ["{amt}/mo (today's money {real})", '월 {amt} (오늘 가치 {real})'],
    fiFinalEarlyTpl: ['Reached at {age} — {gap} years before {retire}', '{age}세에 달성 — 목표 은퇴 나이 {retire}세보다 {gap}년 빠름'],
    fiFinalAtTpl: ['Reached right at your target age {age}', '목표 은퇴 나이 {age}세에 정확히 달성'],
    fiFinalSurplusTpl: ['On track — {amt} above the target at retirement', '순조로움 — 은퇴 시점 목표보다 {amt} 여유'],
    fiFinalShortTpl: ['Short by {short} at age {age} — save {extra}/mo more', '{age}세에 {short} 부족 — 월 저축 {extra} 더 필요'],
    fiFinalNoneTpl: ['Not reached within 80 years at this pace — save {extra}/mo more', '현재 페이스로는 80년 내 미달성 — 월 저축 {extra} 더 필요'],
    fiOutNoteOnTrackTpl: ['At your current pace, projected assets at age {retire} are {surplus} above the inflation-adjusted FIRE target. Returns, taxes and pension income are not modeled — revisit every year.', '현재 페이스면 {retire}세 시점 예상 자산이 물가 상승을 반영한 FIRE 목표보다 {surplus} 많습니다. 세금·연금(국민연금 등)은 반영하지 않았으니 매년 다시 계산해 보세요.'],
    fiOutNoteShortTpl: ['At your current pace you would be {short} short at age {retire}. Saving {needed}/mo (about {extra}/mo more than now) would close the gap by then.', '현재 페이스로는 {retire}세에 목표에 {short} 부족합니다. 월 저축을 {needed}(지금보다 {extra} 더)로 늘리면 그 시점까지 목표에 맞출 수 있습니다.'],

    /* ---- Report ---- */
    rpPrintTitle: ['Compound · Dividend · FIRE Report', '복리 · 배당 · FIRE 리포트'],
    rpPrintDate: ['Generated', '생성일'],
    rpTitle: ['Summary, scenarios & one-page report', '요약·시나리오 비교 & 1페이지 리포트'],
    rpLead: ['This page collects the results of all three calculators. Save different assumptions as scenarios to compare them side by side, copy a share link, copy the summary or CSV, or print a one-page PDF report.', '세 계산기 결과를 한곳에 모았습니다. 조건이 다른 시나리오를 저장해 나란히 비교하고, 공유 링크·요약 텍스트·CSV를 복사하거나 1페이지 PDF 리포트로 인쇄할 수 있습니다.'],
    rpSummaryTitle: ['Current scenario summary', '현재 계산 요약'],
    rpNote: ["For education and planning only. Returns, dividends and inflation are assumptions you entered, not guarantees. Tax is a simplified single rate on total gains; nothing here is investment, tax or legal advice. All calculations run in your browser and your inputs stay in this device's localStorage.", '교육·계획 참고용입니다. 수익률·배당·물가는 입력한 가정일 뿐 보장이 아니며, 세금은 전체 수익에 단일 세율을 적용한 단순 모델입니다. 이 내용은 투자·세무·법률 자문이 아닙니다. 모든 계산은 브라우저 안에서 실행되고 입력값은 이 기기의 localStorage에만 저장됩니다.'],
    rpSaveTitle: ['Save this scenario', '이 조건을 시나리오로 저장'],
    rpNameLabel: ['Scenario name (optional)', '시나리오 이름 (선택)'],
    rpNamePlaceholder: ['e.g. Base case — 20 years at 7%', '예: 기본안 — 20년 · 연 7%'],
    rpSaveHint: ['Up to 8 scenarios are kept in this browser (localStorage). Saving again with the same name replaces it.', '시나리오는 이 브라우저(localStorage)에 최대 8개까지 저장됩니다. 같은 이름으로 다시 저장하면 덮어씁니다.'],
    rpEmpty: ['No saved scenarios yet. Set your numbers in the three calculators and press “Save current calculations”, or load a quick example below.', '저장한 시나리오가 없습니다. 세 계산기에서 조건을 입력하고 “현재 계산 저장”을 누르거나, 아래 예시 시나리오를 불러와 보세요.'],
    rpExampleA: ['＋ Example: steady 7%', '＋ 예시: 안정 7%'],
    rpExampleB: ['＋ Example: conservative 5%', '＋ 예시: 보수 5%'],
    rpExampleC: ['＋ Example: high growth 9%', '＋ 예시: 고성장 9%'],
    rpCompareTitle: ['Saved scenario comparison', '저장한 시나리오 비교'],
    rpCompareEmpty: ['Save at least one scenario to see the comparison table.', '시나리오를 1개 이상 저장하면 비교표가 나타납니다.'],
    rpActionsTitle: ['Share, copy and print', '공유·복사·인쇄'],
    rpShareBtn: ['Copy share link', '공유 링크 복사'],
    rpCopyTextBtn: ['Copy summary text', '요약 텍스트 복사'],
    rpCopyCsvBtn: ['Copy CSV (yearly data)', 'CSV 복사 (연도별 데이터)'],
    rpPrintBtn: ['Print / Save as PDF (1 page)', '인쇄·PDF 저장 (1페이지)'],
    rpShareHint: ['The share link contains your current inputs in the address itself (nothing is uploaded) — anyone who opens it gets the same numbers.', '공유 링크에는 현재 입력값이 주소 안에 담겨 있습니다(서버 업로드 없음). 링크를 연 사람은 같은 숫자로 계산 결과를 봅니다.'],
    rpLInitial: ['Initial investment', '초기 투자금'],
    rpLContrib: ['Contributions', '적립'],
    rpLRate: ['Return · compounding', '수익률 · 복리'],
    rpLInfl: ['inflation', '물가'],
    rpLNominal: ['Nominal (pre-tax)', '명목 자산 (세전)'],
    rpLTax: ['Tax', '세금'],
    rpLAfterTax: ['After-tax value', '세후 자산'],
    rpLReal: ["Real value (today's money)", '실질 가치 (오늘 돈)'],
    rpLRatio: ['Principal : growth', '원금 : 수익'],
    rpLDvYield: ['Dividend yield', '배당수익률'],
    rpLDvFinalMonthly: ['Final-year monthly dividend (after tax)', '마지막 해 월 세후 배당'],
    rpLDvAchieve: ['Target monthly dividend reached', '목표 월 배당 달성'],
    rpLDvDrip: ['DRIP advantage (ON − OFF)', 'DRIP 효과 (ON − OFF)'],
    rpLDvOnOff: ['DRIP ON vs OFF portfolio', 'DRIP ON vs OFF 포트폴리오'],
    rpLFiTarget: ["FIRE target (today's money)", 'FIRE 목표 (오늘 가치)'],
    rpLFiTargetNom: ['Target at retirement age (future money)', '은퇴 시점 목표 (미래 가치)'],
    rpLFiProj: ['Projected assets at retirement age', '은퇴 시점 예상 자산'],
    rpLFiGap: ['Shortfall / surplus at retirement', '은퇴 시점 부족 / 여유'],
    rpLFiFireAge: ['FIRE age at this pace', '현재 페이스 달성 나이'],
    rpLFiReq: ['Monthly savings needed', '필요 월 저축액'],
    rpThName: ['Scenario', '시나리오'],
    rpThAfterTax: ['After-tax value', '세후 자산'],
    rpThReal: ["Real value (today's money)", '실질 가치'],
    rpThMonthly: ['Final monthly dividend (after tax)', '최종 월 세후 배당'],
    rpThAchieve: ['Target dividend reached', '목표 배당 달성'],
    rpThFireAge: ['FIRE age', 'FIRE 나이'],
    rpThTarget: ["FIRE target (today's money)", 'FIRE 목표 (오늘 가치)'],
    scLoad: ['Load', '불러오기'],
    scDelete: ['Delete', '삭제'],
    scMetaTpl: ['{date} · {cur} · {years}yr · {rate}%', '{date} · {cur} · {years}년 · 연 {rate}%'],
    scKpiAfterTaxTpl: ['After-tax {v}', '세후 {v}'],
    scKpiMonthlyTpl: ['Monthly dividend {v}', '월 배당 {v}'],
    scKpiFireTpl: ['FIRE age {v}', 'FIRE 나이 {v}'],
    scDefaultNameTpl: ['Scenario {n} · {years}yr · {rate}%', '시나리오 {n} · {years}년 · 연 {rate}%'],
    savedToast: ['Scenario saved.', '시나리오를 저장했습니다.'],
    replacedToast: ['Scenario with the same name was replaced.', '같은 이름의 시나리오를 새 내용으로 바꿨습니다.'],
    loadedToast: ['Scenario loaded.', '시나리오를 불러왔습니다.'],
    deletedToast: ['Scenario deleted.', '시나리오를 삭제했습니다.'],
    maxToast: ['Up to 8 scenarios — delete one first.', '시나리오는 최대 8개입니다. 하나를 삭제한 뒤 저장해 주세요.'],
    shareToast: ['Share link copied.', '공유 링크를 복사했습니다.'],
    shareLoadedToast: ['Shared scenario loaded from the link.', '링크에 담긴 시나리오를 불러왔습니다.'],
    shareFailToast: ['This share link could not be read — showing the default example.', '공유 링크를 읽을 수 없어 기본 예시를 표시합니다.'],
    csvToast: ['Yearly data copied as CSV.', '연도별 데이터를 CSV로 복사했습니다.'],
    textToast: ['Summary text copied.', '요약 텍스트를 복사했습니다.'],
    stTitle: ['[Compound · Dividend · FIRE Lab] Summary', '[복리·배당·FIRE 랩] 계산 요약'],
    stCompound: ['— Compound interest —', '— 복리 투자 —'],
    stDividend: ['— Dividend reinvestment (DRIP) —', '— 배당 재투자(DRIP) —'],
    stFire: ['— FIRE —', '— FIRE 은퇴 자금 —'],
    stDisclaimer: ['For education only — not investment, tax or legal advice.', '교육·참고용이며 투자·세무·법률 자문이 아닙니다.'],
    idxYears: ['years', '년'],
    idxPerMonth: ['/mo', '/월'],
    rpLInfl2: ['inflation', '물가'],

    /* ---- FAQ ---- */
    faqNo: ['FAQ', '자주 묻는 질문'],
    faqTitle: ['How the calculators work', '계산 방식 알아보기'],
    faq1Q: ['How is the compound interest calculated?', '복리는 어떻게 계산되나요?'],
    faq1A: ['The balance grows at the annual return divided by the compounding periods per year (7% with monthly compounding = 0.07 ÷ 12 = 0.5833% a month), and each contribution is added at the end of the period after that growth. Contributions follow your schedule: monthly contributions are spread evenly over the compounding periods (12 ÷ periods per period), and annual contributions are added once at the year end. After the period ends, tax is applied once on total gains (nominal value − principal) at your chosen rate, and the real value divides the after-tax value by (1 + inflation)^years to show what it is worth in today\'s money. For example, 10,000,000 at 7% compounded monthly for 20 years becomes 10,000,000 × (1 + 0.07/12)^240 ≈ 40,387,388 before tax.', '매 복리 주기마다 잔액이 (연 수익률 ÷ 연간 복리 횟수)만큼 늘어납니다(연 7%·월 복리 = 0.07 ÷ 12 = 월 0.5833%). 적립금은 그 성장 뒤 주기 말에 더해지며, 월 적립은 복리 주기에 맞춰 균등 배분(12 ÷ 연간 복리 횟수)되고 연 적립은 해마다 말에 한 번 더해집니다. 기간이 끝나면 전체 수익(명목 자산 − 원금)에 선택한 세율을 한 번 적용하고, 실질 가치는 세후 자산을 (1 + 물가)^연수로 나눠 오늘 돈으로 환산합니다. 예: 1,000만 원을 연 7%·월 복리로 20년 두면 세전 10,000,000 × (1 + 0.07/12)^240 ≈ 40,387,388원입니다.'],
    faq2Q: ['Why does compounding frequency change the result?', '복리 주기에 따라 결과가 왜 달라지나요?'],
    faq2A: ['With the same quoted annual return, the more often interest is added, the more often you earn interest on interest. At 7% over one year, a lump sum becomes ×1.0700 compounded annually, ×1.0719 compounded quarterly and ×1.0723 compounded monthly. With monthly contributions the difference is small; with annual compounding, that year\'s monthly contributions wait until the year-end compounding date, which is realistic for products that credit interest once a year.', '같은 연 수익률이라도 이자가 붙는 횟수가 많을수록 이자에 다시 이자가 붙습니다. 연 7%로 1년 뒤 원금은 연 복리 ×1.0700, 분기 복리 ×1.0719, 월 복리 ×1.0723이 됩니다. 월 적립이면 차이는 작고, 연 복리에서는 그해 월 적립금이 연말 복리 시점까지 기다렸다가 합쳐지는데 이는 이자를 1년에 한 번 붙이는 상품과 비슷합니다.'],
    faq3Q: ['How does the DRIP (dividend reinvestment) comparison work?', 'DRIP(배당 재투자) 비교는 어떻게 계산하나요?'],
    faq3A: ['Each year, the dividend is the portfolio value at the start of the year × that year\'s yield. The yield starts at the annual dividend yield you enter and changes every year by (1 + dividend growth) ÷ (1 + share price growth) — if dividends grow faster than the share price, the yield on the current portfolio value rises. Dividends are taxed at your chosen rate. With DRIP ON, the after-tax dividend buys more shares at the year end, so next year\'s dividend is calculated on a larger portfolio. With DRIP OFF, the dividend is paid out as cash and not reinvested. The difference in final portfolio value is the DRIP advantage. The target monthly dividend date is the first point when the reinvested portfolio\'s after-tax annual dividend ÷ 12 reaches your target.', '매년 배당금은 연초 포트폴리오 가치 × 그해 배당수익률입니다. 배당수익률은 입력한 연 배당수익률에서 시작해 해마다 (1 + 배당 성장률) ÷ (1 + 주가 성장률)배로 변합니다 — 배당이 주가보다 빨리 자라면 현재 가치 기준 배당수익률이 높아집니다. 배당금에는 선택한 세율이 적용됩니다. DRIP ON이면 세후 배당금을 연말에 더 투자해 이듬해 배당금이 더 큰 포트폴리오를 기준으로 계산되고, DRIP OFF면 배당금을 현금으로 받아 재투자하지 않습니다. 최종 포트폴리오 가치의 차이가 DRIP 효과입니다. 목표 월 배당 달성 시점은 재투자 포트폴리오의 연 세후 배당금 ÷ 12가 처음 목표에 닿는 때입니다.'],
    faq4Q: ['How is the FIRE number calculated?', 'FIRE 목표 자금은 어떻게 계산되나요?'],
    faq4A: ['FIRE number = annual living expenses ÷ safe withdrawal rate. At 4% SWR and ₩2,500,000 a month (₩30,000,000 a year), the target is ₩30,000,000 ÷ 0.04 = ₩750,000,000 in today\'s money. Because expenses rise with inflation, the target at your retirement age is that number × (1 + inflation)^years, and it is compared with your projected assets (current assets growing at the expected return plus 12 × monthly savings added each year end). The FIRE age at your current pace is the first age where projected assets reach that age\'s inflation-adjusted target. If you are short at your target retirement age, the required monthly savings solves for the monthly amount that would close the gap by then: (target − current assets × (1 + r)^n) ÷ (12 × ((1 + r)^n − 1) ÷ r).', 'FIRE 목표 자금 = 은퇴 후 연 생활비 ÷ 안전인출률입니다. SWR 4%에 월 250만 원(연 3,000만 원)이면 오늘 가치로 3,000만 원 ÷ 0.04 = 7억 5,000만 원입니다. 생활비는 물가만큼 오르므로 은퇴 나이 시점의 목표는 그 금액 × (1 + 물가)^연수이고, 이를 예상 자산(현재 자산이 연 수익률로 늘고 해마다 말에 월 저축 × 12가 더해짐)과 비교합니다. 현재 페이스 달성 나이는 예상 자산이 그 나이의 물가 반영 목표에 처음 닿는 나이입니다. 목표 은퇴 나이에 부족하면, 그때까지 부족분을 메우는 월 저축액을 역산합니다: (목표 − 현재 자산 × (1 + r)^n) ÷ (12 × ((1 + r)^n − 1) ÷ r).'],
    faq5Q: ['What are Lean, Regular and Fat FIRE?', 'Lean·Regular·Fat FIRE는 무엇인가요?'],
    faq5A: ['Lean FIRE uses a smaller budget — here 70% of your retirement expenses — and reaches independence sooner. Regular FIRE is 100% of your planned expenses. Fat FIRE is 150%, a more comfortable lifestyle with more spending room. All three keep the same withdrawal rate, so the targets are simply 0.7×, 1.0× and 1.5× your regular FIRE number, and the bars show how much of each your projected assets at retirement age cover.', 'Lean FIRE는 은퇴 생활비의 70%만 쓰는 절약형으로 더 빨리 자유에 도달합니다. Regular FIRE는 계획한 생활비의 100%, Fat FIRE는 150%로 여유 있는 소비 생활을 뜻합니다. 세 구간 모두 같은 인출률을 쓰므로 목표 금액은 Regular FIRE의 0.7배·1.0배·1.5배이고, 막대는 은퇴 나이 시점 예상 자산이 각 구간 목표를 얼마나 채우는지 보여 줍니다.'],
    faq6Q: ['Is my data saved anywhere? Is this financial advice?', '입력한 정보는 어디에 저장되나요? 투자 자문인가요?'],
    faq6A: ["All calculations run inside your browser. Your inputs, saved scenarios, currency, language and theme are kept only in this device's localStorage, and a share link puts your inputs in the URL itself — nothing is uploaded. Only anonymous page views and button-click statistics are collected by Google Analytics (G-DNGVSZ3SN9); the amounts you enter are never sent. This tool is for education and planning; it does not account for taxes other than the single rate you choose, pensions, health costs or market ups and downs, and it is not investment, tax or legal advice.", '모든 계산은 브라우저 안에서 실행됩니다. 입력값·저장한 시나리오·통화·언어·테마는 이 기기의 localStorage에만 남고, 공유 링크는 입력값을 주소 자체에 담으므로 어디에도 업로드되지 않습니다. Google Analytics(G-DNGVSZ3SN9)로 익명 페이지 조회와 버튼 클릭 통계만 수집하며 입력한 금액은 전송되지 않습니다. 이 도구는 교육·계획 참고용으로, 고른 단일 세율 외의 세금·연금·의료비·시장 변동성은 반영하지 않으며 투자·세무·법률 자문이 아닙니다.'],

    /* ---- Gear / footer ---- */
    gearNo: ['GEAR', '관련 용품'],
    gearTitle: ['Desk picks for tracking your money', '재테크 기록에 어울리는 책상 용품'],
    gearSub: ['Optional picks from AliExpress that pair with this calculator — an HP 12c financial calculator, an accounting ledger book, an adjustable laptop stand, a PU leather desk pad and a 48-month budget planner.', '이 계산기와 함께 쓰기 좋은 알리익스프레스 추천 용품입니다 — HP 12c 금융 계산기, 회계 장부 노트, 높이 조절 노트북 거치대, PU 가죽 책상 매트, 48개월 예산 플래너.'],
    gear1Cat: ['Financial calculator', '금융 계산기'],
    gear1Name: ['HP 12c Financial Calculator — Time Value of Money Keys', 'HP 12c 재무용 금융 계산기 — 화폐의 시간가치 키'],
    gear1Desc: ['Check compound growth, loan payments and present value by hand with the classic N / I / PV / PMT / FV keys.', 'N / I / PV / PMT / FV 키로 복리 성장·대출 상환·현재 가치를 직접 검산할 수 있습니다.'],
    gear2Cat: ['Ledger notebook', '가계부 노트'],
    gear2Name: ['Accounting Ledger Book 8.5×6 — Spiral Expense Tracker Notebook', '회계 장부 노트 8.5×6 — 스프링 제본 수입지출 기록장'],
    gear2Desc: ['Write down monthly income, savings and dividends by hand — a simple record that keeps your FIRE plan on track.', '월 수입·저축·배당금을 손으로 기록하며 FIRE 계획을 꾸준히 점검해 보세요.'],
    gear3Cat: ['Laptop stand', '노트북 거치대'],
    gear3Name: ['Adjustable Aluminum Laptop Stand — 6-Level Height, Foldable (8–16 inch)', '높이 6단계 조절 알루미늄 노트북 거치대 (8~16인치, 접이식)'],
    gear3Desc: ['Raise your screen to eye level for long sessions reviewing your portfolio and comparing scenarios.', '포트폴리오 점검·시나리오 비교처럼 오래 앉아 있을 때 화면을 눈높이로 올려 줍니다.'],
    gear4Cat: ['Desk mat', '책상 매트'],
    gear4Name: ['Large PU Leather Desk Pad / Desk Blotter (Non-Slip, Waterproof)', '대형 PU 가죽 책상 매트·데스크 패드 (미끄럼 방지·방수)'],
    gear4Desc: ['A clean, tidy desk for your monthly money review — calculator, notebook and mouse on one protective mat.', '월간 재테크 점검 때 계산기·노트·마우스를 한자리에 두는 넓은 보호 매트.'],
    gear5Cat: ['Budget planner', '예산 플래너'],
    gear5Name: ['48-Month Spiral Monthly Bill & Budget Planner Notebook', '48개월 스프링 월간 가계부·예산 플래너 노트'],
    gear5Desc: ['A 48-month bill and budget tracker to turn your monthly savings number into a habit.', '48개월치 납부·예산 기록으로 월 저축액을 습관으로 만들어 줍니다.'],
    gearCta: ['View on AliExpress ↗', '알리익스프레스에서 보기 ↗'],
    disclosure: ['Disclosure: As an AliExpress Affiliate, we earn from qualifying purchases at no extra cost to you. 고지: 이 사이트는 알리익스프레스 제휴 프로그램에 참여하고 있으며, 자격 있는 구매가 발생하면 추가 비용 없이 수수료를 받습니다.', 'Disclosure: As an AliExpress Affiliate, we earn from qualifying purchases at no extra cost to you. 고지: 이 사이트는 알리익스프레스 제휴 프로그램에 참여하고 있으며, 자격 있는 구매가 발생하면 추가 비용 없이 수수료를 받습니다.'],
    footerText1: ['Compound Interest, Dividend & FIRE Lab — a free personal-finance calculator by Everyday Smart Living', '복리·배당·FIRE 랩 — Everyday Smart Living이 만든 무료 재테크 계산기'],
    legalPrivacy: ['Privacy Policy', '개인정보처리방침'],
    legalTerms: ['Terms of Use', '이용약관'],
    legalContact: ['Contact', '문의하기'],
    footerShop: ['Digital downloads & templates', '디지털 상품·템플릿'],
    footerShopNote: ['Printable planners, budget trackers, 4K wallpapers and video loops made by the same studio.', '같은 스튜디오가 만든 인쇄용 플래너·예산 트래커·4K 배경화면·영상 루프.'],
    browseStore: ['Browse the whole store', '전체 상품 보기'],
    footerAlso: ['Also from Everyday Smart Living', 'Everyday Smart Living의 다른 도구'],
    footerNote: ["All calculations run inside your browser and the values you enter are never sent anywhere. Store links go to Gumroad and product links may be AliExpress affiliate links; your inputs are not shared with them. Only anonymous page-view and interaction statistics are collected by Google Analytics (G-DNGVSZ3SN9). Results are educational estimates based on the assumptions you enter — not investment, tax or legal advice, and not a guarantee of returns.", '모든 계산은 브라우저 안에서 실행되며 입력한 값은 어디에도 전송되지 않습니다. 상품 링크는 Gumroad 또는 알리익스프레스 제휴 링크일 수 있으며 입력값은 공유되지 않습니다. Google Analytics(G-DNGVSZ3SN9)로 익명 페이지 조회·상호작용 통계만 수집합니다. 결과는 입력한 가정에 기반한 교육용 추정치로, 투자·세무·법률 자문이 아니며 수익을 보장하지 않습니다.'],
    footerTagline: ['Compound it, reinvest the dividends, and know your number.', '복리로 키우고, 배당을 재투자하고, 나의 숫자를 알아두세요.']
  };

  var I18N = { en: {}, ko: {} };
  (function () {
    for (var k in STR) {
      if (Object.prototype.hasOwnProperty.call(STR, k)) {
        I18N.en[k] = STR[k][0];
        I18N.ko[k] = STR[k][1];
      }
    }
  })();

  var META_TEXT = {
    en: {
      title: 'Compound Interest, Dividend & FIRE Lab — Compound Growth, DRIP Dividend & FIRE Calculator',
      desc: 'Free compound interest simulator with tax and inflation, dividend reinvestment (DRIP) calculator with dividend growth and target monthly dividend date, and a FIRE calculator based on the 4% safe withdrawal rule (Lean / Regular / Fat FIRE). Save scenarios, compare them, copy a share link or CSV, and print a one-page PDF report. Everything runs in your browser.'
    },
    ko: {
      title: '복리·배당 재투자·FIRE 계산기 — 복리 투자 시뮬레이터, DRIP 배당 계산기, 은퇴 자금(FIRE) 계산기',
      desc: '세금과 물가를 반영한 복리 투자 시뮬레이터, 배당 재투자(DRIP ON/OFF) 비교와 배당 성장·목표 월 배당 달성 시점을 계산하는 배당 계산기, 안전인출률(4% 룰) 기반 FIRE 은퇴 자금 계산기(Lean/Regular/Fat FIRE)를 제공하는 무료 재테크 도구입니다. 시나리오 저장·비교·공유 링크·CSV·1페이지 PDF 리포트를 지원하고 모든 계산은 브라우저 안에서 실행됩니다.'
    }
  };

  /* =====================================================================
   * 3. State & helpers
   * ===================================================================== */

  var state = {
    lang: 'en',
    theme: 'light',
    cur: 'KRW',
    tab: 'compound',
    initialized: false,
    cfRes: null,
    dvRes: null,
    fiRes: null,
    scenarios: [],
    timersMeta: {}
  };

  function $(id) { return document.getElementById(id); }
  function qs(sel) { return document.querySelector(sel); }
  function qsa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function radioVal(name, fallback) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : fallback;
  }
  function setRadio(name, value) {
    var el = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (el) { el.checked = true; }
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function fin(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function t(key) {
    var v = I18N[state.lang] && I18N[state.lang][key];
    return v !== undefined ? v : (I18N.en[key] !== undefined ? I18N.en[key] : key);
  }
  function tpl(key, vars) {
    var s = t(key);
    return s.replace(/\{(\w+)\}/g, function (m, name) {
      return (vars && vars[name] !== undefined) ? String(vars[name]) : m;
    });
  }
  function num(id) { var el = $(id); var v = el ? parseFloat(el.value) : NaN; return isFinite(v) ? v : 0; }
  function setText(id, text) { var el = $(id); if (el) { el.textContent = text; } }
  function setHTML(id, html) { var el = $(id); if (el) { el.innerHTML = html; } }
  function track(name, params) {
    try {
      if (typeof window.gtag === 'function') { window.gtag('event', name, params || {}); }
    } catch (e) { /* ignore */ }
  }
  function debounce(key, fn, ms) {
    if (state.timersMeta[key]) { clearTimeout(state.timersMeta[key]); }
    state.timersMeta[key] = setTimeout(function () {
      state.timersMeta[key] = null;
      fn();
    }, ms);
  }
  var toastTimer = null;
  function showToast(msg) {
    var el = $('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }
  function copyText(text, toastMsg) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(ok ? toastMsg : t('copyFailMsg'));
      } catch (e) { showToast(t('copyFailMsg')); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(toastMsg);
      }).catch(fallback);
    } else { fallback(); }
  }
  function readStore(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function writeStore(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) { /* ignore */ }
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---- Formatting ---- */
  function trim1(x) { return String(Math.round(x * 10) / 10); }
  function fmtNumber(v) { return Math.round(v).toLocaleString('en-US'); }
  function fmtDecimal(v) { return (Math.round(v * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function fmtMoney(v) {
    if (!isFinite(v)) { return '—'; }
    var neg = v < 0;
    var a = Math.abs(v);
    var s = state.cur === 'USD' ? ('$' + fmtNumber(a)) : ('₩' + fmtNumber(a));
    return (neg ? '−' : '') + s;
  }
  function fmtCompact(v) {
    if (!isFinite(v)) { return '—'; }
    var neg = v < 0;
    var a = Math.abs(v);
    var s;
    if (state.cur === 'USD') {
      if (a >= 1e9) { s = '$' + trim1(a / 1e9) + 'B'; }
      else if (a >= 1e6) { s = '$' + trim1(a / 1e6) + 'M'; }
      else if (a >= 1e4) { s = '$' + trim1(a / 1e3) + 'K'; }
      else { s = '$' + fmtNumber(a); }
    } else {
      if (a >= 1e12) { s = trim1(a / 1e12) + '조 원'; }
      else if (a >= 1e8) { s = trim1(a / 1e8) + '억 원'; }
      else if (a >= 1e4) { s = fmtNumber(a / 1e4) + '만 원'; }
      else { s = '₩' + fmtNumber(a); }
    }
    return (neg ? '−' : '') + s;
  }
  function fmtAxis(v) {
    if (!isFinite(v)) { return ''; }
    if (state.cur === 'USD') {
      if (v >= 1e9) { return '$' + trim1(v / 1e9) + 'B'; }
      if (v >= 1e6) { return '$' + trim1(v / 1e6) + 'M'; }
      if (v >= 1e3) { return '$' + trim1(v / 1e3) + 'K'; }
      return '$' + Math.round(v);
    }
    if (v >= 1e12) { return trim1(v / 1e12) + '조'; }
    if (v >= 1e8) { return trim1(v / 1e8) + '억'; }
    if (v >= 1e4) { return trim1(v / 1e4) + '만'; }
    return String(Math.round(v));
  }
  function pct1(v) { return String(Math.round(v * 10) / 10); }

  /* =====================================================================
   * 4. Pure calculations (also exposed as window.CFR for verification)
   * ===================================================================== */

  /* ---- 4.1 Compound interest ---- */
  function computeCompound(inp) {
    var years = clamp(Math.round(fin(inp.years, 20)), 1, 60);
    var m = [12, 4, 1].indexOf(Number(inp.comp)) !== -1 ? Number(inp.comp) : 12;
    var rate = clamp(fin(inp.rate, 0), 0, 30) / 100;
    var i = rate / m;
    var taxRate = clamp(fin(inp.tax, 0), 0, 60) / 100;
    var infl = clamp(fin(inp.infl, 0), 0, 20) / 100;
    var initial = Math.max(0, fin(inp.initial, 0));
    var contrib = Math.max(0, fin(inp.contrib, 0));
    var freq = inp.contribFreq === 'annual' ? 'annual' : 'monthly';
    var perPeriod = freq === 'monthly' ? contrib * (12 / m) : 0;

    var B = initial;
    var principal = initial;
    var rows = [{
      year: 0, principal: initial, gross: initial, tax: 0, afterTax: initial,
      real: initial, contribCum: 0
    }];
    var N = m * years;
    for (var p = 1; p <= N; p++) {
      B = B * (1 + i);
      var add;
      if (freq === 'monthly') { add = perPeriod; }
      else { add = (p % m === 0) ? contrib : 0; }
      B += add;
      principal += add;
      if (p % m === 0) {
        var y = p / m;
        var gain = B - principal;
        var tax = gain > 0 ? gain * taxRate : 0;
        var afterTax = B - tax;
        rows.push({
          year: y, principal: principal, gross: B, tax: tax, afterTax: afterTax,
          real: afterTax / Math.pow(1 + infl, y), contribCum: principal - initial
        });
      }
    }
    var last = rows[rows.length - 1];
    var gross = last.gross;
    var gain = gross - last.principal;
    return {
      years: years, m: m, rate: rate, taxRate: taxRate, infl: infl,
      initial: initial, contrib: contrib, contribFreq: freq,
      rows: rows,
      gross: gross,
      principal: last.principal,
      contribTotal: last.principal - initial,
      gain: gain,
      tax: last.tax,
      afterTax: last.afterTax,
      real: last.real,
      principalShare: gross > 0 ? last.principal / gross : 0,
      gainShare: gross > 0 ? gain / gross : 0,
      multiple: last.principal > 0 ? gross / last.principal : 0
    };
  }

  /* ---- 4.2 Dividend reinvestment (DRIP) ---- */
  function computeDividend(inp) {
    var years = clamp(Math.round(fin(inp.years, 20)), 1, 60);
    var yield0 = clamp(fin(inp.yieldPct, 0), 0, 30) / 100;
    var gd = clamp(fin(inp.divGrowth, 0), -20, 30) / 100;
    var gp = clamp(fin(inp.priceGrowth, 0), -20, 30) / 100;
    var taxRate = clamp(fin(inp.tax, 0), 0, 60) / 100;
    var initial = Math.max(0, fin(inp.initial, 0));
    var monthly = Math.max(0, fin(inp.monthly, 0));
    var target = Math.max(0, fin(inp.target, 0));
    var horizon = Math.max(ACHIEVE_HORIZON, years);

    var V = initial;          /* DRIP ON portfolio */
    var Voff = initial;       /* DRIP OFF portfolio */
    var cumGross = 0, cumNet = 0, cumGrossOff = 0, cumNetOff = 0, cashCum = 0;
    var rows = [{
      year: 0, yieldPct: yield0 * 100, onValue: initial, offValue: initial,
      gross: 0, net: 0, monthlyNet: 0, cumNet: 0, cumGross: 0, cashCum: 0,
      offGross: 0, offNet: 0, offCumNet: 0
    }];
    for (var y = 1; y <= horizon; y++) {
      var yieldY = yield0 * Math.pow(1 + gd, y - 1) / Math.pow(1 + gp, y - 1);
      var grossOn = V * yieldY;
      var netOn = grossOn * (1 - taxRate);
      cumGross += grossOn; cumNet += netOn;
      var grossOff = Voff * yieldY;
      var netOff = grossOff * (1 - taxRate);
      cumGrossOff += grossOff; cumNetOff += netOff; cashCum += netOff;
      /* year-end: price growth, reinvested dividend (ON), contributions */
      V = V * (1 + gp) + netOn + 12 * monthly;
      Voff = Voff * (1 + gp) + 12 * monthly;
      rows.push({
        year: y, yieldPct: yieldY * 100, onValue: V, offValue: Voff,
        gross: grossOn, net: netOn, monthlyNet: netOn / 12,
        cumNet: cumNet, cumGross: cumGross, cashCum: cashCum,
        offGross: grossOff, offNet: netOff, offCumNet: cumNetOff
      });
    }
    var fin0 = rows[years];
    var final0 = rows[years];
    var ach = dividendAchievement(rows, target);
    return {
      years: years, yield0: yield0, gd: gd, gp: gp, taxRate: taxRate,
      initial: initial, monthly: monthly, target: target, horizon: horizon,
      rows: rows,
      final: final0,
      finalYieldPct: final0.yieldPct,
      finalGross: final0.gross,
      finalNet: final0.net,
      finalMonthly: final0.monthlyNet,
      onValue: final0.onValue,
      offValue: final0.offValue,
      dripDiff: final0.onValue - final0.offValue,
      cumNet: final0.cumNet,
      cashCum: final0.cashCum,
      contribTotal: monthly * 12 * years,
      achieve: ach,
      _fin0: fin0
    };
  }

  function dividendAchievement(rows, target) {
    if (!(target > 0)) { return { status: 'none', noTarget: true }; }
    var maxY = rows.length - 1;
    var prev = 0;
    for (var y = 1; y <= maxY; y++) {
      var cur = rows[y].monthlyNet;
      if (cur >= target) {
        var frac;
        if (cur > prev) { frac = (target - prev) / (cur - prev); } else { frac = 1; }
        frac = clamp(frac, 0, 1);
        return {
          status: 'ok',
          years: (y - 1) + frac,
          yearIndex: y,
          monthly: cur,
          prevMonthly: prev
        };
      }
      prev = cur;
    }
    return { status: 'none', noTarget: false, lastMonthly: rows[maxY].monthlyNet };
  }

  /* ---- 4.3 FIRE ---- */
  function computeFire(inp) {
    var age = clamp(Math.round(fin(inp.age, 35)), 15, 85);
    var retireAge = clamp(Math.round(fin(inp.retire, 55)), age + 1, 95);
    var n = retireAge - age;
    var assets = Math.max(0, fin(inp.assets, 0));
    var monthly = Math.max(0, fin(inp.monthly, 0));
    var r = clamp(fin(inp.rate, 0), 0, 30) / 100;
    var infl = clamp(fin(inp.infl, 0), 0, 20) / 100;
    var expense = Math.max(0, fin(inp.expense, 0));
    var swr = clamp(fin(inp.swr, 4), 1, 12) / 100;

    var annualExpense = expense * 12;
    var targetToday = swr > 0 ? annualExpense / swr : 0;
    var targetNom = targetToday * Math.pow(1 + infl, n);

    var proj = [assets];
    var B = assets;
    for (var k = 1; k <= 80; k++) {
      B = B * (1 + r) + 12 * monthly;
      proj.push(B);
    }
    var projectedAtRetire = proj[n];
    var realAtRetire = projectedAtRetire / Math.pow(1 + infl, n);

    var fireYears = null;
    for (var j = 0; j <= 80; j++) {
      var targetJ = targetToday * Math.pow(1 + infl, j);
      if (proj[j] >= targetJ) { fireYears = j; break; }
    }
    var fireAge = fireYears === null ? null : age + fireYears;

    var surplus = projectedAtRetire - targetNom;
    var growth = Math.pow(1 + r, n);
    var neededMonthly;
    if (n <= 0) { neededMonthly = 0; }
    else if (r === 0) { neededMonthly = Math.max(0, (targetNom - assets) / (12 * n)); }
    else { neededMonthly = Math.max(0, (targetNom - assets * growth) / (12 * (growth - 1) / r)); }
    var extraMonthly = Math.max(0, neededMonthly - monthly);

    var tierTargets = { lean: targetNom * 0.7, regular: targetNom, fat: targetNom * 1.5 };
    var coverage = {
      lean: tierTargets.lean > 0 ? projectedAtRetire / tierTargets.lean : 1,
      regular: tierTargets.regular > 0 ? projectedAtRetire / tierTargets.regular : 1,
      fat: tierTargets.fat > 0 ? projectedAtRetire / tierTargets.fat : 1
    };

    /* chart range: up to max(retireAge, fireAge) + 5 years, capped at age+80 */
    var lastYears = Math.max(n, fireYears === null ? n : fireYears) + 5;
    lastYears = clamp(lastYears, n + 1, Math.min(80, 95 - age));
    var chartProj = [];
    var chartTarget = [];
    for (var c = 0; c <= lastYears; c++) {
      chartProj.push(proj[c]);
      chartTarget.push(targetToday * Math.pow(1 + infl, c));
    }

    return {
      age: age, retireAge: retireAge, n: n, assets: assets, monthly: monthly,
      r: r, infl: infl, expense: expense, swr: swr,
      targetToday: targetToday, targetNom: targetNom,
      projectedAtRetire: projectedAtRetire, realAtRetire: realAtRetire,
      surplus: surplus,
      fireYears: fireYears, fireAge: fireAge,
      neededMonthly: neededMonthly, extraMonthly: extraMonthly,
      tiers: tierTargets, coverage: coverage,
      monthlyWithdrawNom: projectedAtRetire * swr / 12,
      monthlyWithdrawReal: projectedAtRetire * swr / 12 / Math.pow(1 + infl, n),
      chartLastYears: lastYears, chartProj: chartProj, chartTarget: chartTarget,
      proj: proj
    };
  }

  /* =====================================================================
   * 5. Input read / normalize / write
   * ===================================================================== */

  var TAX_OPTIONS = ['15.4', '15', '9', '0', 'custom'];
  function taxFromSel(taxSel, taxCustom) {
    var sel = TAX_OPTIONS.indexOf(String(taxSel)) !== -1 ? String(taxSel) : '15.4';
    var custom = clamp(fin(taxCustom, 15.4), 0, 60);
    var tax = sel === 'custom' ? custom : parseFloat(sel);
    return { taxSel: sel, taxCustom: custom, tax: clamp(fin(tax, 0), 0, 60) };
  }

  function normalizeCf(o) {
    o = o || {};
    var tx = taxFromSel(o.taxSel, o.taxCustom);
    return {
      initial: clamp(fin(o.initial, 10000000), 0, 1e12),
      contrib: clamp(fin(o.contrib, 500000), 0, 1e11),
      contribFreq: o.contribFreq === 'annual' ? 'annual' : 'monthly',
      years: clamp(Math.round(fin(o.years, 20)), 1, 60),
      rate: clamp(fin(o.rate, 7), 0, 30),
      comp: [12, 4, 1].indexOf(Number(o.comp)) !== -1 ? Number(o.comp) : 12,
      taxSel: tx.taxSel, taxCustom: tx.taxCustom, tax: tx.tax,
      infl: clamp(fin(o.infl, 2.5), 0, 20),
      real: o.real === false ? false : true
    };
  }
  function normalizeDv(o) {
    o = o || {};
    var tx = taxFromSel(o.taxSel, o.taxCustom);
    return {
      initial: clamp(fin(o.initial, 10000000), 0, 1e12),
      monthly: clamp(fin(o.monthly, 500000), 0, 1e11),
      years: clamp(Math.round(fin(o.years, 20)), 1, 60),
      yieldPct: clamp(fin(o.yieldPct, 3.5), 0, 30),
      divGrowth: clamp(fin(o.divGrowth, 5), -20, 30),
      priceGrowth: clamp(fin(o.priceGrowth, 5), -20, 30),
      taxSel: tx.taxSel, taxCustom: tx.taxCustom, tax: tx.tax,
      target: clamp(fin(o.target, 1000000), 0, 1e9)
    };
  }
  function normalizeFi(o) {
    o = o || {};
    var age = clamp(Math.round(fin(o.age, 35)), 15, 85);
    var retire = clamp(Math.round(fin(o.retire, 55)), age + 1, 95);
    return {
      age: age,
      retire: retire,
      assets: clamp(fin(o.assets, 30000000), 0, 1e12),
      monthly: clamp(fin(o.monthly, 1000000), 0, 1e9),
      rate: clamp(fin(o.rate, 7), 0, 30),
      infl: clamp(fin(o.infl, 2.5), 0, 20),
      expense: clamp(fin(o.expense, 2500000), 0, 1e9),
      swr: clamp(fin(o.swr, 4), 1, 12)
    };
  }

  /* ---- Compound DOM ---- */
  function readCf() {
    var sel = $('cf-tax') ? $('cf-tax').value : '15.4';
    var custom = num('cf-tax-custom');
    var tx = taxFromSel(sel, custom);
    return normalizeCf({
      initial: num('cf-initial'), contrib: num('cf-contrib'),
      contribFreq: radioVal('cf-freq', 'monthly'),
      years: num('cf-years'), rate: num('cf-rate'),
      comp: parseInt(radioVal('cf-comp', '12'), 10),
      taxSel: tx.taxSel, taxCustom: tx.taxCustom,
      infl: num('cf-infl'),
      real: $('cf-real') ? $('cf-real').checked : true
    });
  }
  function writeCf(o) {
    o = normalizeCf(o);
    if ($('cf-initial')) { $('cf-initial').value = o.initial; }
    if ($('cf-contrib')) { $('cf-contrib').value = o.contrib; }
    setRadio('cf-freq', o.contribFreq);
    if ($('cf-years')) { $('cf-years').value = o.years; }
    if ($('cf-rate')) { $('cf-rate').value = o.rate; }
    setRadio('cf-comp', String(o.comp));
    if ($('cf-tax')) { $('cf-tax').value = o.taxSel; }
    if ($('cf-tax-custom')) { $('cf-tax-custom').value = o.taxCustom; }
    if ($('cf-tax-custom-field')) { $('cf-tax-custom-field').hidden = o.taxSel !== 'custom'; }
    if ($('cf-infl')) { $('cf-infl').value = o.infl; }
    if ($('cf-real')) { $('cf-real').checked = o.real; }
  }

  /* ---- Dividend DOM ---- */
  function readDv() {
    var sel = $('dv-tax') ? $('dv-tax').value : '15.4';
    var custom = num('dv-tax-custom');
    var tx = taxFromSel(sel, custom);
    return normalizeDv({
      initial: num('dv-initial'), monthly: num('dv-monthly'), years: num('dv-years'),
      yieldPct: num('dv-yield'), divGrowth: num('dv-dg'), priceGrowth: num('dv-pg'),
      taxSel: tx.taxSel, taxCustom: tx.taxCustom, target: num('dv-target')
    });
  }
  function writeDv(o) {
    o = normalizeDv(o);
    if ($('dv-initial')) { $('dv-initial').value = o.initial; }
    if ($('dv-monthly')) { $('dv-monthly').value = o.monthly; }
    if ($('dv-years')) { $('dv-years').value = o.years; }
    if ($('dv-yield')) { $('dv-yield').value = o.yieldPct; }
    if ($('dv-dg')) { $('dv-dg').value = o.divGrowth; }
    if ($('dv-pg')) { $('dv-pg').value = o.priceGrowth; }
    if ($('dv-tax')) { $('dv-tax').value = o.taxSel; }
    if ($('dv-tax-custom')) { $('dv-tax-custom').value = o.taxCustom; }
    if ($('dv-tax-custom-field')) { $('dv-tax-custom-field').hidden = o.taxSel !== 'custom'; }
    if ($('dv-target')) { $('dv-target').value = o.target; }
  }

  /* ---- FIRE DOM ---- */
  function readFi() {
    return normalizeFi({
      age: num('fi-age'), retire: num('fi-retire'), assets: num('fi-assets'),
      monthly: num('fi-monthly'), rate: num('fi-rate'), infl: num('fi-infl'),
      expense: num('fi-expense'), swr: num('fi-swr')
    });
  }
  function writeFi(o) {
    o = normalizeFi(o);
    if ($('fi-age')) { $('fi-age').value = o.age; }
    if ($('fi-retire')) { $('fi-retire').value = o.retire; }
    if ($('fi-assets')) { $('fi-assets').value = o.assets; }
    if ($('fi-monthly')) { $('fi-monthly').value = o.monthly; }
    if ($('fi-rate')) { $('fi-rate').value = o.rate; }
    if ($('fi-infl')) { $('fi-infl').value = o.infl; }
    if ($('fi-expense')) { $('fi-expense').value = o.expense; }
    if ($('fi-swr')) { $('fi-swr').value = o.swr; }
    markSwrPreset(o.swr);
  }
  function markSwrPreset(swr) {
    var btns = qsa('#fi-swr-presets .preset-btn');
    for (var i = 0; i < btns.length; i++) {
      var v = parseFloat(btns[i].getAttribute('data-swr'));
      btns[i].classList.toggle('is-active', Math.abs(v - swr) < 0.001);
    }
  }

  function applyCurrencySymbols() {
    var sym = state.cur === 'USD' ? '$' : '₩';
    var ids = ['cf-initial-sym', 'cf-contrib-sym', 'dv-initial-sym', 'dv-monthly-sym', 'dv-target-sym',
      'fi-assets-sym', 'fi-monthly-sym', 'fi-expense-sym'];
    for (var i = 0; i < ids.length; i++) { setText(ids[i], sym); }
    var tags = ['cf-cur-tag', 'dv-cur-tag', 'fi-cur-tag'];
    for (var j = 0; j < tags.length; j++) { setText(tags[j], state.cur === 'USD' ? '$ USD' : '₩ KRW'); }
    setText('cur-label', state.cur === 'USD' ? '$ USD' : '₩ KRW');
  }

  /* =====================================================================
   * 6. Charts (inline SVG, no libraries)
   * ===================================================================== */

  function niceCeil(v) {
    if (!(v > 0)) { return 1; }
    var exp = Math.floor(Math.log10(v));
    var f = v / Math.pow(10, exp);
    var nf;
    if (f <= 1) { nf = 1; }
    else if (f <= 2) { nf = 2; }
    else if (f <= 2.5) { nf = 2.5; }
    else if (f <= 5) { nf = 5; }
    else { nf = 10; }
    return nf * Math.pow(10, exp);
  }

  function renderChart(el, opt) {
    if (!el) { return; }
    var W = 640, H = 250, padL = 48, padR = 12, padT = 12, padB = 28;
    var n = opt.x.length;
    if (n < 2) { el.innerHTML = ''; return; }
    var maxV = 0;
    for (var s = 0; s < opt.series.length; s++) {
      var vals = opt.series[s].values;
      for (var k = 0; k < vals.length; k++) {
        if (vals[k] > maxV) { maxV = vals[k]; }
      }
    }
    var yMax = niceCeil(maxV);
    function px(i) { return padL + (W - padL - padR) * (i / (n - 1)); }
    function py(v) { return H - padB - (Math.max(0, v) / yMax) * (H - padT - padB); }
    var parts = [];
    /* grid + y labels */
    for (var g = 0; g <= 4; g++) {
      var gv = yMax * g / 4;
      var gy = py(gv);
      parts.push('<line class="grid" x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '"></line>');
      parts.push('<text class="axis-text" x="' + (padL - 6) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end">' + esc(fmtAxis(gv)) + '</text>');
    }
    /* x ticks */
    var step = Math.max(1, Math.ceil((n - 1) / 6));
    for (var xi = 0; xi < n; xi += step) {
      parts.push('<text class="axis-text" x="' + px(xi).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(opt.xLabel(xi)) + '</text>');
    }
    if ((n - 1) % step !== 0) {
      parts.push('<text class="axis-text" x="' + px(n - 1).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="end">' + esc(opt.xLabel(n - 1)) + '</text>');
    }
    /* areas first */
    for (var a = 0; a < opt.series.length; a++) {
      var sr = opt.series[a];
      if (!sr.fill) { continue; }
      var d = 'M' + px(0).toFixed(1) + ',' + py(0).toFixed(1);
      for (var i1 = 0; i1 < n; i1++) { d += ' L' + px(i1).toFixed(1) + ',' + py(sr.values[i1]).toFixed(1); }
      d += ' L' + px(n - 1).toFixed(1) + ',' + py(0).toFixed(1) + ' Z';
      parts.push('<path class="' + sr.fill + '" d="' + d + '"></path>');
    }
    /* lines */
    for (var b = 0; b < opt.series.length; b++) {
      var ln = opt.series[b];
      var dl = '';
      for (var i2 = 0; i2 < n; i2++) {
        dl += (i2 === 0 ? 'M' : ' L') + px(i2).toFixed(1) + ',' + py(ln.values[i2]).toFixed(1);
      }
      parts.push('<path class="' + ln.cls + (ln.dash ? ' dashed' : '') + '" d="' + dl + '"></path>');
      var lx = px(n - 1), ly = py(ln.values[n - 1]);
      parts.push('<circle class="dot-' + (ln.cls === 'line-1' ? '1' : ln.cls === 'line-2' ? '2' : '3') + '" cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="3.5"></circle>');
    }
    if (opt.markerIndex !== undefined && opt.markerIndex !== null && opt.markerIndex >= 0 && opt.markerIndex < n) {
      var mx = px(opt.markerIndex);
      parts.push('<line class="grid" x1="' + mx.toFixed(1) + '" y1="' + padT + '" x2="' + mx.toFixed(1) + '" y2="' + (H - padB) + '" stroke-dasharray="3 3"></line>');
      if (opt.markerLabel) {
        var anchor = mx > W - 80 ? 'end' : 'middle';
        parts.push('<text class="axis-text" x="' + mx.toFixed(1) + '" y="' + (padT + 9) + '" text-anchor="' + anchor + '">' + esc(opt.markerLabel) + '</text>');
      }
    }
    el.innerHTML = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(opt.aria || 'chart') + '">' + parts.join('') + '</svg>';
  }

  /* =====================================================================
   * 7. Render — Compound
   * ===================================================================== */

  function recalcCf(trackIt) {
    var inp = readCf();
    writeStore(STORE_CF, inp);
    var r = computeCompound(inp);
    state.cfRes = { inp: inp, r: r };
    renderCf(inp, r);
    renderReport();
    if (trackIt) { track('cf_calculate', { years: inp.years, rate: inp.rate, comp: inp.comp }); }
  }

  function renderCf(inp, r) {
    setText('cf-out-aftertax', fmtMoney(r.afterTax));
    setText('cf-out-status', tpl('cfStatusTpl', { gross: fmtMoney(r.gross), tax: fmtMoney(r.tax) }));
    setText('cf-out-gross', fmtMoney(r.gross));
    setText('cf-out-gross-sub', tpl('cfGrossSubTpl', { x: fmtDecimal(r.multiple) }));
    setText('cf-out-principal', fmtMoney(r.principal));
    setText('cf-out-principal-sub', t('cfPrincipalSub'));
    setText('cf-out-gain', fmtMoney(r.afterTax - r.principal));
    setText('cf-out-gain-sub', tpl('cfGainSubTpl', { rate: pct1(r.taxRate * 100) }));
    if (inp.real) {
      setText('cf-out-real', fmtMoney(r.real));
      setText('cf-out-real-sub', tpl('cfRealSubTpl', { inf: pct1(r.infl * 100), years: r.years }));
    } else {
      setText('cf-out-real', '—');
      setText('cf-out-real-sub', t('cfRealLabel'));
    }

    setText('cf-bd-initial', fmtMoney(r.initial));
    if (r.contribFreq === 'annual') {
      setText('cf-bd-contrib', tpl('cfBdContribAnnualTpl', { amt: fmtMoney(r.contrib), years: r.years }));
    } else {
      setText('cf-bd-contrib', tpl('cfBdContribTpl', { amt: fmtMoney(r.contrib), years: r.years }));
    }
    setText('cf-bd-principal', fmtMoney(r.principal));
    setText('cf-bd-gain', fmtMoney(r.gain));
    setText('cf-bd-tax', tpl('cfBdTaxTpl', { amt: fmtMoney(r.tax), rate: pct1(r.taxRate * 100) }));
    setText('cf-bd-ratio', tpl('cfBdRatioTpl', { p: Math.round(r.principalShare * 100), g: Math.round(r.gainShare * 100) }));
    setText('cf-bd-aftertax', fmtMoney(r.afterTax));

    /* chart */
    var xs = [], gross = [], principal = [], real = [];
    for (var i = 0; i < r.rows.length; i++) {
      xs.push(r.rows[i].year);
      gross.push(r.rows[i].gross);
      principal.push(r.rows[i].principal);
      real.push(inp.real ? r.rows[i].real : r.rows[i].afterTax);
    }
    renderChart($('cf-chart'), {
      x: xs,
      xLabel: function (idx) { return state.lang === 'ko' ? (xs[idx] + '년') : (xs[idx] + 'y'); },
      series: [
        { cls: 'line-1', fill: 'area-total', values: gross },
        { cls: 'line-3', fill: 'area-principal', values: principal },
        { cls: 'line-3', dash: true, values: real }
      ],
      aria: t('cfChartTitle')
    });

    /* table */
    var rows = [];
    for (var j = 1; j < r.rows.length; j++) {
      var row = r.rows[j];
      rows.push('<tr><td>' + row.year + '</td><td>' + esc(fmtMoney(row.principal)) + '</td><td>' + esc(fmtMoney(row.gross)) +
        '</td><td>' + esc(fmtMoney(row.tax)) + '</td><td>' + esc(fmtMoney(row.afterTax)) + '</td><td>' + esc(fmtMoney(row.real)) + '</td></tr>');
    }
    setHTML('cf-tbody', rows.join(''));
  }

  function buildCfSummaryText(inp, r) {
    return [
      t('stCompound'),
      t('cfBdInitial') + ': ' + fmtMoney(r.initial),
      t('cfBdContrib') + ': ' + (r.contribFreq === 'annual'
        ? tpl('cfBdContribAnnualTpl', { amt: fmtMoney(r.contrib), years: r.years })
        : tpl('cfBdContribTpl', { amt: fmtMoney(r.contrib), years: r.years })),
      t('cfRateLabel') + ': ' + pct1(r.rate * 100) + '% · ' + t(r.m === 12 ? 'cfCompMonthly' : r.m === 4 ? 'cfCompQuarterly' : 'cfCompAnnual') + ' · ' + t('rpLInfl') + ' ' + pct1(r.infl * 100) + '%',
      t('cfOutGrossLabel') + ': ' + fmtMoney(r.gross),
      t('cfBdTax') + ': ' + tpl('cfBdTaxTpl', { amt: fmtMoney(r.tax), rate: pct1(r.taxRate * 100) }),
      t('cfOutAfterTaxLabel') + ': ' + fmtMoney(r.afterTax),
      t('cfOutRealLabel') + ': ' + fmtMoney(r.real)
    ].join('\n');
  }

  /* =====================================================================
   * 8. Render — Dividend
   * ===================================================================== */

  function recalcDv(trackIt) {
    var inp = readDv();
    writeStore(STORE_DV, inp);
    var r = computeDividend(inp);
    state.dvRes = { inp: inp, r: r };
    renderDv(inp, r);
    renderReport();
    if (trackIt) { track('dv_calculate', { years: inp.years, yieldPct: inp.yieldPct }); }
  }

  function achieveTexts(r) {
    var ach = r.achieve;
    if (ach.noTarget) {
      return { main: t('dvAchieveNoTarget'), sub: '—', short: t('dvAchieveNoTarget') };
    }
    if (ach.status === 'ok') {
      if (ach.years < 1) {
        return {
          main: t('dvAchieveWithin1'),
          sub: tpl('dvAchieveSubTpl', { y: 1, m: fmtMoney(ach.monthly) }),
          short: t('dvAchieveWithin1')
        };
      }
      var yy = Math.floor(ach.years + 1e-9);
      var mm = Math.round((ach.years - yy) * 12);
      if (mm >= 12) { yy += 1; mm = 0; }
      return {
        main: tpl('dvAchieveTpl', { y: yy, m: mm }),
        sub: tpl('dvAchieveSubTpl', { y: ach.yearIndex, m: fmtMoney(ach.monthly) }),
        short: tpl('dvAchieveTpl', { y: yy, m: mm })
      };
    }
    return {
      main: t('dvAchieveNone'),
      sub: tpl('dvAchieveNoneSubTpl', { m: fmtMoney(ach.lastMonthly === undefined ? 0 : ach.lastMonthly), t: fmtMoney(r.target) }),
      short: t('dvAchieveNone')
    };
  }

  function renderDv(inp, r) {
    var achT = achieveTexts(r);
    setText('dv-out-annual', fmtMoney(r.finalNet));
    setText('dv-out-status', tpl('dvStatusTpl', { m: fmtMoney(r.finalMonthly), g: fmtMoney(r.finalGross) }));
    setText('dv-out-monthly', fmtMoney(r.finalMonthly));
    setText('dv-out-monthly-sub', tpl('dvMonthlySubTpl', { g: fmtMoney(r.finalGross / 12) }));
    setText('dv-out-achieve', achT.main);
    setText('dv-out-achieve-sub', achT.sub);
    setText('dv-out-port-on', fmtMoney(r.onValue));
    setText('dv-out-port-on-sub', tpl('dvPortOnSubTpl', { off: fmtCompact(r.offValue) }));
    setText('dv-out-drip', fmtMoney(r.dripDiff));
    setText('dv-out-drip-sub', t('dvDripSub'));

    setText('dv-on-value', fmtMoney(r.onValue));
    setText('dv-on-cum', tpl('dvOnCumTpl', { amt: fmtMoney(r.cumNet) }));
    setText('dv-off-value', fmtMoney(r.offValue));
    setText('dv-off-cum', tpl('dvOffCumTpl', { amt: fmtMoney(r.cashCum) }));

    setText('dv-bd-initial', fmtMoney(r.initial));
    setText('dv-bd-contrib', tpl('dvBdContribTpl', { amt: fmtMoney(r.monthly), years: r.years, total: fmtMoney(r.contribTotal) }));
    setText('dv-bd-y0', tpl('dvBdY0Tpl', { y: pct1(r.yield0 * 100) }));
    setText('dv-bd-yfinal', tpl('dvBdYfinalTpl', { y: pct1(r.finalYieldPct), dg: pct1(r.gd * 100), pg: pct1(r.gp * 100) }));
    setText('dv-bd-gross', tpl('dvBdGrossTpl', { g: fmtMoney(r.finalGross) }));
    setText('dv-bd-tax', fmtMoney(r.finalGross - r.finalNet));
    setText('dv-bd-net', tpl('dvBdNetTpl', { n: fmtMoney(r.finalNet) }));

    /* chart: DRIP ON vs OFF for the chosen period */
    var xs = [], onV = [], offV = [];
    for (var i = 0; i <= r.years; i++) {
      xs.push(r.rows[i].year);
      onV.push(r.rows[i].onValue);
      offV.push(r.rows[i].offValue);
    }
    renderChart($('dv-chart'), {
      x: xs,
      xLabel: function (idx) { return state.lang === 'ko' ? (xs[idx] + '년') : (xs[idx] + 'y'); },
      series: [
        { cls: 'line-1', fill: 'area-total', values: onV },
        { cls: 'line-2', values: offV }
      ],
      aria: t('dvChartTitle')
    });

    /* table */
    var rows = [];
    for (var j = 1; j <= r.years; j++) {
      var row = r.rows[j];
      rows.push('<tr><td>' + row.year + '</td><td>' + pct1(row.yieldPct) + '%</td><td>' + esc(fmtMoney(row.onValue)) +
        '</td><td>' + esc(fmtMoney(row.gross)) + '</td><td>' + esc(fmtMoney(row.net)) + '</td><td>' + esc(fmtMoney(row.monthlyNet)) +
        '</td><td>' + esc(fmtMoney(row.offValue)) + '</td></tr>');
    }
    setHTML('dv-tbody', rows.join(''));
  }

  function buildDvSummaryText(inp, r) {
    var achT = achieveTexts(r);
    return [
      t('stDividend'),
      t('dvInitialLabel') + ': ' + fmtMoney(r.initial) + ' · ' + t('dvMonthlyLabel') + ': ' + fmtMoney(r.monthly) + ' × ' + r.years + (state.lang === 'ko' ? '년' : 'y'),
      t('dvBdY0') + ': ' + pct1(r.yield0 * 100) + '% → ' + tpl('dvBdYfinalTpl', { y: pct1(r.finalYieldPct), dg: pct1(r.gd * 100), pg: pct1(r.gp * 100) }),
      t('dvBdNet') + ': ' + fmtMoney(r.finalNet) + ' (' + fmtMoney(r.finalMonthly) + '/m)',
      t('dvOutAchieveLabel') + ': ' + achT.main,
      t('dvOutPortOnLabel') + ': ' + fmtMoney(r.onValue) + ' · DRIP OFF: ' + fmtMoney(r.offValue),
      t('dvOutDripLabel') + ': ' + fmtMoney(r.dripDiff)
    ].join('\n');
  }

  /* =====================================================================
   * 9. Render — FIRE
   * ===================================================================== */

  function recalcFi(trackIt) {
    var inp = readFi();
    writeStore(STORE_FI, inp);
    var r = computeFire(inp);
    state.fiRes = { inp: inp, r: r };
    renderFi(inp, r);
    renderReport();
    if (trackIt) { track('fire_calculate', { age: inp.age, retire: inp.retire, swr: inp.swr }); }
  }

  function fireAgeValue(r) {
    if (r.fireAge === null) { return '—'; }
    return tpl('fiFireAgeTpl', { age: r.fireAge });
  }
  function fireAgeShort(r) {
    if (r.fireAge === null) { return '—'; }
    return tpl('fiFireAgeTpl', { age: r.fireAge });
  }

  function renderFi(inp, r) {
    setText('fi-out-target', fmtMoney(r.targetToday));
    setText('fi-out-target-nom', tpl('fiStatusTpl', { age: r.retireAge, amt: fmtMoney(r.targetNom) }));

    setText('fi-out-proj', fmtMoney(r.projectedAtRetire));
    setText('fi-out-proj-sub', tpl('fiProjSubTpl', { amt: fmtMoney(r.realAtRetire) }));

    setText('fi-out-fireage', fireAgeValue(r));
    if (r.fireYears === null) { setText('fi-out-fireage-sub', t('fiFireAgeNone')); }
    else if (r.fireYears === 0) { setText('fi-out-fireage-sub', t('fiFireAgeNow')); }
    else { setText('fi-out-fireage-sub', tpl('fiFireAgeSubTpl', { k: r.fireYears })); }

    /* gap metric */
    var gapLabelEl = $('fi-out-gap-label');
    var gapMetric = $('fi-out-gap') ? $('fi-out-gap').parentNode : null;
    if (r.surplus >= 0) {
      if (gapLabelEl) { gapLabelEl.textContent = t('fiGapSurplus'); }
      setText('fi-out-gap', fmtMoney(r.surplus));
      if (gapMetric) { gapMetric.className = 'metric is-good'; }
    } else {
      if (gapLabelEl) { gapLabelEl.textContent = t('fiGapShort'); }
      setText('fi-out-gap', fmtMoney(r.surplus));
      if (gapMetric) { gapMetric.className = 'metric is-warn'; }
    }
    setText('fi-out-gap-sub', tpl('fiGapSubTpl', { age: r.retireAge }));

    /* required monthly */
    setText('fi-out-required', fmtMoney(r.neededMonthly));
    if (r.extraMonthly <= 0) { setText('fi-out-required-sub', t('fiReqSubEnough')); }
    else { setText('fi-out-required-sub', tpl('fiReqSubTpl', { extra: fmtMoney(r.extraMonthly) })); }

    /* tiers */
    var keys = ['lean', 'regular', 'fat'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var cov = r.coverage[k];
      setText('fi-' + k + '-target', fmtMoney(r.tiers[k]));
      setText('fi-' + k + '-val', cov >= 1 ? t('fiTierDone') : tpl('fiTierCoverTpl', { pct: Math.round(cov * 100) }));
      var fill = $('fi-' + k + '-fill');
      if (fill) {
        fill.style.width = clamp(cov * 100, 0, 100).toFixed(1) + '%';
        fill.className = 'tier-fill' + (k === 'lean' ? ' is-lean' : k === 'fat' ? ' is-fat' : '') + (cov < 1 ? ' is-short' : '');
      }
    }

    /* highlight rows */
    setText('fi-bd-assets', fmtMoney(r.assets));
    setText('fi-bd-years', tpl('fiBdYearsTpl', { n: r.n, a: r.age, b: r.retireAge }));
    setText('fi-bd-save', tpl('fiBdSaveTpl', { amt: fmtMoney(r.monthly), n: r.n, total: fmtMoney(r.monthly * 12 * r.n) }));
    setText('fi-bd-targetnom', fmtMoney(r.targetNom));
    setText('fi-bd-proj', fmtMoney(r.projectedAtRetire));
    setText('fi-bd-withdraw', tpl('fiBdWithdrawTpl', { amt: fmtMoney(r.monthlyWithdrawNom), real: fmtMoney(r.monthlyWithdrawReal) }));

    if (r.surplus >= 0) {
      if (r.fireAge !== null && r.fireAge < r.retireAge) {
        setText('fi-bd-final', tpl('fiFinalEarlyTpl', { age: r.fireAge, gap: r.retireAge - r.fireAge, retire: r.retireAge }));
      } else if (r.fireAge !== null && r.fireAge === r.retireAge) {
        setText('fi-bd-final', tpl('fiFinalAtTpl', { age: r.retireAge }));
      } else {
        setText('fi-bd-final', tpl('fiFinalSurplusTpl', { amt: fmtMoney(r.surplus) }));
      }
      setText('fi-out-note', tpl('fiOutNoteOnTrackTpl', { retire: r.retireAge, surplus: fmtMoney(r.surplus) }));
    } else if (r.fireAge === null) {
      setText('fi-bd-final', tpl('fiFinalNoneTpl', { extra: fmtMoney(r.extraMonthly) }));
      setText('fi-out-note', tpl('fiOutNoteShortTpl', { retire: r.retireAge, short: fmtMoney(-r.surplus), needed: fmtMoney(r.neededMonthly), extra: fmtMoney(r.extraMonthly) }));
    } else {
      setText('fi-bd-final', tpl('fiFinalShortTpl', { age: r.retireAge, short: fmtMoney(-r.surplus), extra: fmtMoney(r.extraMonthly) }));
      setText('fi-out-note', tpl('fiOutNoteShortTpl', { retire: r.retireAge, short: fmtMoney(-r.surplus), needed: fmtMoney(r.neededMonthly), extra: fmtMoney(r.extraMonthly) }));
    }

    /* chart */
    var xs = [], labels = [], proj = r.chartProj, tgt = r.chartTarget;
    for (var c = 0; c < proj.length; c++) { xs.push(c); }
    renderChart($('fi-chart'), {
      x: xs,
      xLabel: function (idx) { return state.lang === 'ko' ? ((r.age + idx) + '세') : ('Age ' + (r.age + idx)); },
      series: [
        { cls: 'line-1', fill: 'area-total', values: proj },
        { cls: 'line-2', dash: true, values: tgt }
      ],
      markerIndex: r.fireYears !== null && r.fireYears <= r.chartLastYears ? r.fireYears : null,
      markerLabel: r.fireYears !== null && r.fireYears <= r.chartLastYears ? tpl('fiFireAgeTpl', { age: r.age + r.fireYears }) : '',
      aria: t('fiChartTitle')
    });
  }

  function buildFiSummaryText(inp, r) {
    return [
      t('stFire'),
      t('fiAgeLabel') + ': ' + r.age + ' → ' + t('fiRetireLabel') + ': ' + r.retireAge + ' (' + t('idxYears') + ' ' + r.n + ')',
      t('fiOutTargetLabel') + ': ' + fmtMoney(r.targetToday) + ' (' + t('fiBdTargetNom') + ': ' + fmtMoney(r.targetNom) + ')',
      t('fiOutProjLabel') + ': ' + fmtMoney(r.projectedAtRetire) + ' (' + t('fiOutRealLabel') + ': ' + fmtMoney(r.realAtRetire) + ')',
      t('fiOutFireAgeLabel') + ': ' + fireAgeValue(r),
      (r.surplus >= 0 ? t('fiGapSurplus') : t('fiGapShort')) + ': ' + fmtMoney(r.surplus),
      t('fiOutReqLabel') + ': ' + fmtMoney(r.neededMonthly) + t('idxPerMonth'),
      t('fiBdFinal') + ': ' + ($('fi-bd-final') ? $('fi-bd-final').textContent : '')
    ].join('\n');
  }

  /* =====================================================================
   * 10. Report, scenarios, share, CSV
   * ===================================================================== */

  function kvRow(label, value) {
    return '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }

  function renderReport() {
    if (!state.cfRes || !state.dvRes || !state.fiRes) { return; }
    var cf = state.cfRes.r, cfi = state.cfRes.inp;
    var dv = state.dvRes.r, dvi = state.dvRes.inp;
    var fi = state.fiRes.r, fii = state.fiRes.inp;
    var achT = achieveTexts(dv);

    /* Compound block */
    var cfRows = [];
    cfRows.push(kvRow(t('rpLInitial'), fmtMoney(cf.initial)));
    cfRows.push(kvRow(t('rpLContrib'), cf.contribFreq === 'annual'
      ? tpl('cfBdContribAnnualTpl', { amt: fmtMoney(cf.contrib), years: cf.years })
      : tpl('cfBdContribTpl', { amt: fmtMoney(cf.contrib), years: cf.years })));
    cfRows.push(kvRow(t('rpLRate'), pct1(cf.rate * 100) + '% · ' + t(cf.m === 12 ? 'cfCompMonthly' : cf.m === 4 ? 'cfCompQuarterly' : 'cfCompAnnual') + ' · ' + t('rpLInfl') + ' ' + pct1(cf.infl * 100) + '%'));
    cfRows.push(kvRow(t('rpLNominal'), fmtMoney(cf.gross)));
    cfRows.push(kvRow(t('rpLTax'), tpl('cfBdTaxTpl', { amt: fmtMoney(cf.tax), rate: pct1(cf.taxRate * 100) })));
    cfRows.push(kvRow(t('rpLAfterTax'), fmtMoney(cf.afterTax)));
    if (cfi.real) { cfRows.push(kvRow(t('rpLReal'), fmtMoney(cf.real))); }
    cfRows.push(kvRow(t('rpLRatio'), Math.round(cf.principalShare * 100) + '% : ' + Math.round(cf.gainShare * 100) + '%'));
    setHTML('rp-cf-list', cfRows.join(''));

    /* Dividend block */
    var dvRows = [];
    dvRows.push(kvRow(t('rpLInitial'), fmtMoney(dv.initial)));
    dvRows.push(kvRow(t('dvMonthlyLabel'), fmtMoney(dv.monthly) + ' × ' + dv.years + (state.lang === 'ko' ? '년' : 'y')));
    dvRows.push(kvRow(t('rpLDvYield'), pct1(dv.yield0 * 100) + '% → ' + pct1(dv.finalYieldPct) + '% (' + pct1(dv.gd * 100) + '% / ' + pct1(dv.gp * 100) + '%)'));
    dvRows.push(kvRow(t('rpLDvFinalMonthly'), fmtMoney(dv.finalMonthly)));
    dvRows.push(kvRow(t('rpLDvAchieve'), achT.short));
    dvRows.push(kvRow(t('rpLDvOnOff'), fmtMoney(dv.onValue) + ' / ' + fmtMoney(dv.offValue)));
    dvRows.push(kvRow(t('rpLDvDrip'), fmtMoney(dv.dripDiff)));
    setHTML('rp-dv-list', dvRows.join(''));

    /* FIRE block */
    var fiRows = [];
    fiRows.push(kvRow(t('fiAgeLabel') + ' → ' + t('fiRetireLabel'), fi.age + ' → ' + fi.retireAge + ' (' + (state.lang === 'ko' ? fi.n + '년' : fi.n + 'y') + ')'));
    fiRows.push(kvRow(t('rpLFiTarget'), fmtMoney(fi.targetToday) + ' (' + pct1(fi.swr * 100) + '%)'));
    fiRows.push(kvRow(t('rpLFiTargetNom'), fmtMoney(fi.targetNom)));
    fiRows.push(kvRow(t('rpLFiProj'), fmtMoney(fi.projectedAtRetire)));
    fiRows.push(kvRow(t('rpLFiGap'), fmtMoney(fi.surplus)));
    fiRows.push(kvRow(t('rpLFiFireAge'), fireAgeShort(fi)));
    fiRows.push(kvRow(t('rpLFiReq'), fmtMoney(fi.neededMonthly)));
    setHTML('rp-fi-list', fiRows.join(''));

    /* date */
    try {
      var d = new Date();
      var ds = d.toLocaleDateString(state.lang === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      setText('rp-date', ds);
    } catch (e) { setText('rp-date', ''); }

    renderSaved();
    renderCompare();
  }

  function scenarioFromCurrent(name) {
    return {
      id: 's' + Date.now() + Math.floor(Math.random() * 1000),
      name: name,
      savedAt: new Date().toISOString(),
      cur: state.cur,
      cf: readCf(),
      dv: readDv(),
      fi: readFi()
    };
  }

  function defaultScenarioName() {
    var inp = readCf();
    var n = state.scenarios.length + 1;
    return tpl('scDefaultNameTpl', { n: n, years: inp.years, rate: pct1(inp.rate) });
  }

  function saveScenario(name, silent) {
    var nm = (name || '').trim();
    if (!nm) { nm = defaultScenarioName(); }
    var replaced = false;
    var sc = scenarioFromCurrent(nm);
    var idx = -1;
    for (var i = 0; i < state.scenarios.length; i++) {
      if (state.scenarios[i].name === nm) { idx = i; break; }
    }
    if (idx >= 0) {
      sc.id = state.scenarios[idx].id;
      state.scenarios[idx] = sc;
      replaced = true;
    } else {
      if (state.scenarios.length >= MAX_SCENARIOS) {
        showToast(t('maxToast'));
        return false;
      }
      state.scenarios.push(sc);
    }
    writeStore(STORE_SC, state.scenarios);
    renderSaved();
    renderCompare();
    if (!silent) {
      showToast(replaced ? t('replacedToast') : t('savedToast'));
      track('scenario_save', { replaced: replaced, count: state.scenarios.length });
    }
    return true;
  }

  function loadScenario(id) {
    var sc = null;
    for (var i = 0; i < state.scenarios.length; i++) {
      if (state.scenarios[i].id === id) { sc = state.scenarios[i]; break; }
    }
    if (!sc) { return; }
    state.cur = sc.cur === 'USD' ? 'USD' : 'KRW';
    try { localStorage.setItem(STORE_CUR, state.cur); } catch (e) { /* ignore */ }
    applyCurrencySymbols();
    writeCf(sc.cf); writeDv(sc.dv); writeFi(sc.fi);
    recalcAll();
    showToast(t('loadedToast'));
    track('scenario_load', { name: sc.name });
  }

  function deleteScenario(id) {
    var out = [];
    for (var i = 0; i < state.scenarios.length; i++) {
      if (state.scenarios[i].id !== id) { out.push(state.scenarios[i]); }
    }
    state.scenarios = out;
    writeStore(STORE_SC, state.scenarios);
    renderSaved();
    renderCompare();
    showToast(t('deletedToast'));
    track('scenario_delete', { count: state.scenarios.length });
  }

  function fmtSavedDate(iso) {
    try {
      var d = new Date(iso);
      var m = d.getMonth() + 1, day = d.getDate();
      var hh = d.getHours(); var mi = d.getMinutes();
      var p = function (x) { return x < 10 ? '0' + x : String(x); };
      return state.lang === 'ko' ? ((m) + '/' + day + ' ' + p(hh) + ':' + p(mi)) : ((m) + '/' + day + ' ' + p(hh) + ':' + p(mi));
    } catch (e) { return ''; }
  }

  function computeScenarioMetrics(sc) {
    var cfR = computeCompound(sc.cf);
    var dvR = computeDividend(sc.dv);
    var fiR = computeFire(sc.fi);
    return { cf: cfR, dv: dvR, fi: fiR };
  }

  function renderSaved() {
    var list = $('rp-saved-list');
    if (!list) { return; }
    var empty = $('rp-saved-empty');
    if (!state.scenarios.length) {
      list.innerHTML = '';
      if (empty) { empty.hidden = false; }
      return;
    }
    if (empty) { empty.hidden = true; }
    var html = [];
    for (var i = 0; i < state.scenarios.length; i++) {
      var sc = state.scenarios[i];
      var prevCur = state.cur;
      state.cur = sc.cur === 'USD' ? 'USD' : 'KRW';
      var m = computeScenarioMetrics(sc);
      var meta = tpl('scMetaTpl', {
        date: fmtSavedDate(sc.savedAt),
        cur: sc.cur,
        years: sc.cf.years,
        rate: pct1(sc.cf.rate)
      });
      html.push('<div class="scenario-card" data-id="' + esc(sc.id) + '">' +
        '<div class="scenario-head">' +
        '<div><p class="scenario-name">' + esc(sc.name) + '</p><p class="scenario-meta">' + esc(meta) + '</p></div>' +
        '<div class="scenario-actions">' +
        '<button class="btn btn-sm sc-load" type="button" data-id="' + esc(sc.id) + '">' + esc(t('scLoad')) + '</button>' +
        '<button class="btn btn-sm btn-danger sc-del" type="button" data-id="' + esc(sc.id) + '">' + esc(t('scDelete')) + '</button>' +
        '</div></div>' +
        '<p class="scenario-kpis">' +
        '<span>' + esc(tpl('scKpiAfterTaxTpl', { v: fmtCompact(m.cf.afterTax) })) + '</span>' +
        '<span>' + esc(tpl('scKpiMonthlyTpl', { v: fmtCompact(m.dv.finalMonthly) })) + '</span>' +
        '<span>' + esc(tpl('scKpiFireTpl', { v: m.fi.fireAge !== null ? tpl('fiFireAgeTpl', { age: m.fi.fireAge }) : '—' })) + '</span>' +
        '</p></div>');
      state.cur = prevCur;
    }
    list.innerHTML = html.join('');
  }

  function renderCompare() {
    var head = $('rp-compare-head');
    var body = $('rp-compare-body');
    var emptyEl = $('rp-compare-empty');
    if (!head || !body) { return; }
    if (!state.scenarios.length) {
      head.innerHTML = '';
      body.innerHTML = '';
      if (emptyEl) { emptyEl.hidden = false; }
      return;
    }
    if (emptyEl) { emptyEl.hidden = true; }
    head.innerHTML = '<tr><th>' + esc(t('rpThName')) + '</th><th>' + esc(t('rpThAfterTax')) + '</th><th>' + esc(t('rpThReal')) +
      '</th><th>' + esc(t('rpThMonthly')) + '</th><th>' + esc(t('rpThAchieve')) + '</th><th>' + esc(t('rpThFireAge')) +
      '</th><th>' + esc(t('rpThTarget')) + '</th></tr>';
    var rows = [];
    var prevCur = state.cur;
    for (var i = 0; i < state.scenarios.length; i++) {
      var sc = state.scenarios[i];
      state.cur = sc.cur === 'USD' ? 'USD' : 'KRW';
      var m = computeScenarioMetrics(sc);
      var achT = achieveTexts(m.dv);
      rows.push('<tr><td>' + esc(sc.name) + '</td><td>' + esc(fmtMoney(m.cf.afterTax)) + '</td><td>' + esc(fmtMoney(m.cf.real)) +
        '</td><td>' + esc(fmtMoney(m.dv.finalMonthly)) + '</td><td>' + esc(achT.short) + '</td><td>' +
        esc(m.fi.fireAge === null ? '—' : tpl('fiFireAgeTpl', { age: m.fi.fireAge })) + '</td><td>' + esc(fmtMoney(m.fi.targetToday)) + '</td></tr>');
      state.cur = prevCur;
    }
    body.innerHTML = rows.join('');
  }

  /* ---- Share link ---- */
  function currentInputs() {
    return { cur: state.cur, cf: readCf(), dv: readDv(), fi: readFi() };
  }
  function encodeShare(obj) {
    var json = JSON.stringify(obj);
    var b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return PAGE_URL + '?lang=' + state.lang + '&cur=' + state.cur + '&s=' + b64;
  }
  function decodeShare(s) {
    try {
      var b = String(s).replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) { b += '='; }
      var json = decodeURIComponent(escape(atob(b)));
      var o = JSON.parse(json);
      if (!o || typeof o !== 'object') { return null; }
      return o;
    } catch (e) { return null; }
  }

  /* ---- CSV ---- */
  function buildCsv() {
    var cf = computeCompound(readCf());
    var dv = computeDividend(readDv());
    var maxY = Math.max(cf.years, dv.years);
    var out = [];
    out.push('Year,Currency,Compound_Principal,Compound_Nominal,Compound_Tax,Compound_AfterTax,Compound_Real,DRIP_ON_Portfolio,DRIP_ON_Dividend_PreTax,DRIP_ON_Dividend_AfterTax,DRIP_ON_Monthly_AfterTax,DRIP_OFF_Portfolio,DRIP_OFF_Cumulative_Dividend');
    function r2(v) { return Math.round(v * 100) / 100; }
    for (var y = 1; y <= maxY; y++) {
      var c = y <= cf.years ? cf.rows[y] : null;
      var d = y <= dv.years ? dv.rows[y] : null;
      out.push([
        y,
        state.cur,
        c ? r2(c.principal) : '',
        c ? r2(c.gross) : '',
        c ? r2(c.tax) : '',
        c ? r2(c.afterTax) : '',
        c ? r2(c.real) : '',
        d ? r2(d.onValue) : '',
        d ? r2(d.gross) : '',
        d ? r2(d.net) : '',
        d ? r2(d.monthlyNet) : '',
        d ? r2(d.offValue) : '',
        d ? r2(d.cashCum) : ''
      ].join(','));
    }
    return out.join('\n');
  }

  function buildSummaryText() {
    var cf = state.cfRes, dv = state.dvRes, fi = state.fiRes;
    var lines = [t('stTitle') + ' · ' + state.cur + ' · ' + ($('rp-date') ? $('rp-date').textContent : '')];
    lines.push('');
    lines.push(buildCfSummaryText(cf.inp, cf.r));
    lines.push('');
    lines.push(buildDvSummaryText(dv.inp, dv.r));
    lines.push('');
    lines.push(buildFiSummaryText(fi.inp, fi.r));
    lines.push('');
    lines.push(t('stDisclaimer'));
    return lines.join('\n');
  }

  /* =====================================================================
   * 11. Language / theme / currency / tabs
   * ===================================================================== */

  function updateThemeLabel() {
    var lbl = $('theme-label');
    if (lbl) { lbl.textContent = state.theme === 'dark' ? t('themeLight') : t('themeDark'); }
    var btn = $('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-label', state.theme === 'dark'
        ? (state.lang === 'ko' ? '라이트 테마로 전환' : 'Switch to light theme')
        : (state.lang === 'ko' ? '다크 테마로 전환' : 'Switch to dark theme'));
    }
  }

  function applyLang(lang) {
    state.lang = (lang === 'ko') ? 'ko' : 'en';
    document.documentElement.lang = state.lang;
    var els = qsa('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var key = els[i].getAttribute('data-i18n');
      if (!key) { continue; }
      var val = (I18N[state.lang] && I18N[state.lang][key] !== undefined) ? I18N[state.lang][key] : I18N.en[key];
      if (val !== undefined) { els[i].textContent = val; }
    }
    var phEls = qsa('[data-i18n-ph]');
    for (var p = 0; p < phEls.length; p++) {
      var pk = phEls[p].getAttribute('data-i18n-ph');
      if (!pk) { continue; }
      var pv = (I18N[state.lang] && I18N[state.lang][pk] !== undefined) ? I18N[state.lang][pk] : I18N.en[pk];
      if (pv !== undefined) { phEls[p].setAttribute('placeholder', pv); }
    }
    var md = qs('meta[name="description"]');
    if (md) { md.setAttribute('content', META_TEXT[state.lang].desc); }
    var ogt = qs('meta[property="og:title"]');
    if (ogt) { ogt.setAttribute('content', META_TEXT[state.lang].title); }
    var ogd = qs('meta[property="og:description"]');
    if (ogd) { ogd.setAttribute('content', META_TEXT[state.lang].desc); }
    if (state.lang === 'ko') { document.title = META_TEXT.ko.title; } else { document.title = META_TEXT.en.title; }
    var langLabel = $('lang-label');
    if (langLabel) { langLabel.textContent = state.lang === 'ko' ? 'EN' : '한국어'; }
    var langBtn = $('lang-toggle');
    if (langBtn) {
      langBtn.setAttribute('aria-label', state.lang === 'ko' ? 'Switch to English' : '한국어로 전환');
      langBtn.setAttribute('title', state.lang === 'ko' ? 'English' : '한국어');
    }
    updateThemeLabel();
    applyCurrencySymbols();
    recalcAll();
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    if (state.theme === 'dark') { document.documentElement.setAttribute('data-theme', 'dark'); }
    else { document.documentElement.removeAttribute('data-theme'); }
    updateThemeLabel();
  }

  function setCurrency(cur, loadDefaults) {
    state.cur = cur === 'USD' ? 'USD' : 'KRW';
    try { localStorage.setItem(STORE_CUR, state.cur); } catch (e) { /* ignore */ }
    applyCurrencySymbols();
    if (loadDefaults) {
      var d = defaultsFor(state.cur);
      writeCf(d.cf); writeDv(d.dv); writeFi(d.fi);
      writeStore(STORE_CF, normalizeCf(d.cf));
      writeStore(STORE_DV, normalizeDv(d.dv));
      writeStore(STORE_FI, normalizeFi(d.fi));
    }
    recalcAll();
  }

  function tabFromLocation() {
    var h = (location.hash || '').replace(/^#/, '').toLowerCase();
    if (TAB_IDS.indexOf(h) !== -1) { return h; }
    try {
      var p = new URLSearchParams(location.search).get('tab');
      if (p && TAB_IDS.indexOf(p.toLowerCase()) !== -1) { return p.toLowerCase(); }
    } catch (e) { /* ignore */ }
    return null;
  }

  function activateTab(tab, opts) {
    if (TAB_IDS.indexOf(tab) === -1) { tab = 'compound'; }
    state.tab = tab;
    var btns = qsa('.tab-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === tab;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
      btns[i].tabIndex = on ? 0 : -1;
      if (on) { try { btns[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* ignore */ } }
    }
    var panels = qsa('.tab-panel');
    for (var j = 0; j < panels.length; j++) {
      var isOn = panels[j].getAttribute('data-panel') === tab;
      panels[j].hidden = !isOn;
      panels[j].classList.toggle('active', isOn);
    }
    var o = opts || {};
    if (!o.silent) {
      try { history.replaceState(null, '', '#' + tab); } catch (e) { location.hash = tab; }
    }
    if (tab === 'report') { renderReport(); }
    if (!o.noTrack && state.initialized) { track('tab_switch', { tab: tab }); }
  }

  function recalcAll() {
    recalcCf(false);
    recalcDv(false);
    recalcFi(false);
  }

  /* =====================================================================
   * 12. Events
   * ===================================================================== */

  function bindEvents() {
    /* language */
    var langBtn = $('lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        var next = state.lang === 'ko' ? 'en' : 'ko';
        applyLang(next);
        try { localStorage.setItem(STORE_LANG, next); } catch (e) { /* ignore */ }
        track('lang_switch', { lang: next });
      });
    }
    /* theme */
    var themeBtn = $('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var next = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem(STORE_THEME, next); } catch (e) { /* ignore */ }
        track('theme_switch', { theme: next });
      });
    }
    /* currency */
    var curBtn = $('cur-toggle');
    if (curBtn) {
      curBtn.addEventListener('click', function () {
        var next = state.cur === 'KRW' ? 'USD' : 'KRW';
        setCurrency(next, true);
        showToast(tpl('curToast', { cur: next === 'USD' ? '$ USD' : '₩ KRW' }));
        track('cur_switch', { cur: next });
      });
    }
    /* tabs */
    var tabBtns = qsa('.tab-btn');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].addEventListener('click', function () {
        activateTab(this.getAttribute('data-tab'));
      });
      tabBtns[i].addEventListener('keydown', function (e) {
        var idx = TAB_IDS.indexOf(this.getAttribute('data-tab'));
        var next = null;
        if (e.key === 'ArrowRight') { next = TAB_IDS[(idx + 1) % TAB_IDS.length]; }
        else if (e.key === 'ArrowLeft') { next = TAB_IDS[(idx - 1 + TAB_IDS.length) % TAB_IDS.length]; }
        if (next) { e.preventDefault(); activateTab(next); var b = $('tab-btn-' + next); if (b) { b.focus(); } }
      });
    }
    window.addEventListener('hashchange', function () {
      var tb = tabFromLocation();
      if (tb && tb !== state.tab) { activateTab(tb, { silent: true }); }
    });

    /* generic number/text inputs: recalc on input, track on change */
    function bindInputs(ids, recalc, evtName) {
      for (var k = 0; k < ids.length; k++) {
        (function (id) {
          var el = $(id);
          if (!el) { return; }
          el.addEventListener('input', function () { debounce('calc', recalcAll, 120); });
          el.addEventListener('change', function () { recalcAll(); if (evtName) { track(evtName, { field: id }); } });
        })(ids[k]);
      }
    }
    bindInputs(['cf-initial', 'cf-contrib', 'cf-years', 'cf-rate', 'cf-infl', 'cf-tax-custom'], recalcCf, 'cf_input');
    bindInputs(['dv-initial', 'dv-monthly', 'dv-years', 'dv-yield', 'dv-dg', 'dv-pg', 'dv-target', 'dv-tax-custom'], recalcDv, 'dv_input');
    bindInputs(['fi-age', 'fi-retire', 'fi-assets', 'fi-monthly', 'fi-rate', 'fi-infl', 'fi-expense', 'fi-swr'], recalcFi, 'fi_input');

    /* selects and radios */
    var selCf = ['cf-tax']; var selDv = ['dv-tax'];
    for (var s1 = 0; s1 < selCf.length; s1++) {
      (function (id) {
        var el = $(id);
        if (el) { el.addEventListener('change', function () {
          if ($('cf-tax') && $('cf-tax-custom-field')) { $('cf-tax-custom-field').hidden = $('cf-tax').value !== 'custom'; }
          recalcCf(true);
        }); }
      })(selCf[s1]);
    }
    for (var s2 = 0; s2 < selDv.length; s2++) {
      (function (id) {
        var el = $(id);
        if (el) { el.addEventListener('change', function () {
          if ($('dv-tax') && $('dv-tax-custom-field')) { $('dv-tax-custom-field').hidden = $('dv-tax').value !== 'custom'; }
          recalcDv(true);
        }); }
      })(selDv[s2]);
    }
    var radios = qsa('input[name="cf-freq"], input[name="cf-comp"]');
    for (var r1 = 0; r1 < radios.length; r1++) {
      radios[r1].addEventListener('change', function () { recalcCf(true); });
    }
    var realChk = $('cf-real');
    if (realChk) { realChk.addEventListener('change', function () { recalcCf(true); }); }

    /* FIRE SWR presets */
    var swrBtns = qsa('#fi-swr-presets .preset-btn');
    for (var p1 = 0; p1 < swrBtns.length; p1++) {
      swrBtns[p1].addEventListener('click', function () {
        var v = parseFloat(this.getAttribute('data-swr'));
        if ($('fi-swr')) { $('fi-swr').value = v; }
        markSwrPreset(v);
        recalcFi(false);
        track('fire_swr_preset', { swr: v });
      });
    }

    /* example buttons */
    if ($('cf-example')) { $('cf-example').addEventListener('click', function () {
      var d = defaultsFor(state.cur);
      writeCf(d.cf); recalcCf(true); showToast(t('exampleToast')); track('cf_example', {});
    }); }
    if ($('dv-example')) { $('dv-example').addEventListener('click', function () {
      var d = defaultsFor(state.cur);
      writeDv(d.dv); recalcDv(true); showToast(t('exampleToast')); track('dv_example', {});
    }); }
    if ($('fi-example')) { $('fi-example').addEventListener('click', function () {
      var d = defaultsFor(state.cur);
      writeFi(d.fi); recalcFi(true); showToast(t('exampleToast')); track('fi_example', {});
    }); }

    /* save-as-scenario buttons on each tab */
    function saveAndGoReport() {
      var ok = saveScenario('', false);
      if (ok) { activateTab('report'); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { /* ignore */ } }
    }
    if ($('cf-save')) { $('cf-save').addEventListener('click', saveAndGoReport); }
    if ($('dv-save')) { $('dv-save').addEventListener('click', saveAndGoReport); }
    if ($('fi-save')) { $('fi-save').addEventListener('click', saveAndGoReport); }

    /* copy result buttons */
    if ($('cf-copy')) { $('cf-copy').addEventListener('click', function () {
      copyText(buildCfSummaryText(state.cfRes.inp, state.cfRes.r), t('copyResultToast')); track('copy_result', { tab: 'compound' });
    }); }
    if ($('dv-copy')) { $('dv-copy').addEventListener('click', function () {
      copyText(buildDvSummaryText(state.dvRes.inp, state.dvRes.r), t('copyResultToast')); track('copy_result', { tab: 'dividend' });
    }); }
    if ($('fi-copy')) { $('fi-copy').addEventListener('click', function () {
      copyText(buildFiSummaryText(state.fiRes.inp, state.fiRes.r), t('copyResultToast')); track('copy_result', { tab: 'fire' });
    }); }

    /* report actions */
    if ($('rp-save')) { $('rp-save').addEventListener('click', function () {
      var nameEl = $('rp-name');
      var ok = saveScenario(nameEl ? nameEl.value : '', false);
      if (ok && nameEl) { nameEl.value = ''; }
    }); }
    if ($('rp-saved-list')) {
      $('rp-saved-list').addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('button.sc-load, button.sc-del') : null;
        if (!btn) { return; }
        var id = btn.getAttribute('data-id');
        if (btn.classList.contains('sc-load')) { loadScenario(id); }
        else { deleteScenario(id); }
      });
    }
    if ($('rp-share')) { $('rp-share').addEventListener('click', function () {
      copyText(encodeShare(currentInputs()), t('shareToast')); track('share_copy', {});
    }); }
    if ($('rp-copy-text')) { $('rp-copy-text').addEventListener('click', function () {
      copyText(buildSummaryText(), t('textToast')); track('copy_summary_text', {});
    }); }
    if ($('rp-copy-csv')) { $('rp-copy-csv').addEventListener('click', function () {
      copyText(buildCsv(), t('csvToast')); track('copy_csv', {});
    }); }
    if ($('rp-print')) { $('rp-print').addEventListener('click', function () {
      renderReport();
      track('print_report', {});
      try { window.print(); } catch (e) { /* ignore */ }
    }); }

    /* report quick examples: load inputs and save as scenario */
    function exampleScenario(btnId, nameKey, mutate) {
      var el = $(btnId);
      if (!el) { return; }
      el.addEventListener('click', function () {
        var d = defaultsFor(state.cur);
        mutate(d);
        writeCf(d.cf); writeDv(d.dv); writeFi(d.fi);
        recalcAll();
        var nm = t(nameKey).replace(/^＋\s*/, '');
        saveScenario(nm, false);
        track('example_scenario', { name: nm });
      });
    }
    exampleScenario('rp-example-a', 'rpExampleA', function () { /* defaults: 7% */ });
    exampleScenario('rp-example-b', 'rpExampleB', function (d) {
      d.cf.rate = 5; d.cf.infl = 3;
      d.dv.yieldPct = 4; d.dv.divGrowth = 3; d.dv.priceGrowth = 3;
      d.fi.rate = 5; d.fi.infl = 3;
    });
    exampleScenario('rp-example-c', 'rpExampleC', function (d) {
      d.cf.rate = 9;
      d.dv.yieldPct = 3; d.dv.divGrowth = 7; d.dv.priceGrowth = 8;
      d.fi.rate = 9;
    });

    /* affiliate / gumroad clicks */
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[data-affiliate], a[data-gumroad]') : null;
      if (!a) { return; }
      if (a.hasAttribute('data-affiliate')) { track('affiliate_click', { item: a.getAttribute('data-affiliate'), affiliate_tracking_id: AFFILIATE_TRACKING_ID }); }
      if (a.hasAttribute('data-gumroad')) { track('gumroad_click', { item: a.getAttribute('data-gumroad') }); }
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      try {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* ignore */ });
      } catch (e) { /* ignore */ }
    }
  }

  /* =====================================================================
   * 13. Init
   * ===================================================================== */

  function init() {
    var sp = null;
    try { sp = new URLSearchParams(location.search); } catch (e0) { sp = null; }

    /* language: ?lang= > localStorage > default en */
    var lang = sp ? sp.get('lang') : null;
    if (lang !== 'ko' && lang !== 'en') {
      try { lang = localStorage.getItem(STORE_LANG); } catch (e2) { lang = null; }
    }
    if (lang !== 'ko' && lang !== 'en') { lang = DEFAULT_LANG; }
    state.lang = lang;

    /* theme */
    var theme = null;
    try { theme = localStorage.getItem(STORE_THEME); } catch (e3) { theme = null; }
    applyTheme(theme === 'dark' ? 'dark' : 'light');

    /* currency: ?cur= > localStorage > language default (ko: KRW, en: USD) */
    var cur = sp ? (sp.get('cur') || '').toUpperCase() : null;
    if (cur !== 'KRW' && cur !== 'USD') {
      try { cur = localStorage.getItem(STORE_CUR); } catch (e4) { cur = null; }
    }
    if (cur !== 'KRW' && cur !== 'USD') { cur = lang === 'ko' ? 'KRW' : 'USD'; }

    /* shared scenario in URL */
    var shared = sp ? sp.get('s') : null;
    var sharedObj = shared ? decodeShare(shared) : null;
    var shareOk = false;
    if (sharedObj) {
      shareOk = true;
      if (sharedObj.cur === 'KRW' || sharedObj.cur === 'USD') { cur = sharedObj.cur; }
    }
    state.cur = cur;

    /* stored inputs */
    var d = defaultsFor(state.cur);
    var sCf = sharedObj && sharedObj.cf ? sharedObj.cf : readStore(STORE_CF);
    var sDv = sharedObj && sharedObj.dv ? sharedObj.dv : readStore(STORE_DV);
    var sFi = sharedObj && sharedObj.fi ? sharedObj.fi : readStore(STORE_FI);
    writeCf(sCf ? normalizeCf(sCf) : d.cf);
    writeDv(sDv ? normalizeDv(sDv) : d.dv);
    writeFi(sFi ? normalizeFi(sFi) : d.fi);

    /* scenarios */
    var sc = readStore(STORE_SC);
    state.scenarios = Array.isArray(sc) ? sc.filter(function (x) { return x && x.id && x.cf && x.dv && x.fi; }) : [];

    bindEvents();
    state.initialized = true;
    applyLang(state.lang);

    var y = $('year'); if (y) { y.textContent = String(new Date().getFullYear()); }

    var initialTab = tabFromLocation() || 'compound';
    activateTab(initialTab, { silent: true, noTrack: true });

    if (shared) {
      if (shareOk) { showToast(t('shareLoadedToast')); }
      else { showToast(t('shareFailToast')); }
    }

    registerServiceWorker();
  }

  /* Debug / verification hook (pure calculation helpers) */
  window.CFR = {
    computeCompound: computeCompound,
    computeDividend: computeDividend,
    computeFire: computeFire,
    dividendAchievement: dividendAchievement,
    niceCeil: niceCeil,
    state: state,
    encodeShare: encodeShare,
    decodeShare: decodeShare,
    buildCsv: buildCsv,
    buildSummaryText: buildSummaryText,
    saveScenario: saveScenario,
    constants: {
      AFFILIATE_TRACKING_ID: AFFILIATE_TRACKING_ID,
      PAGE_URL: PAGE_URL,
      MAX_SCENARIOS: MAX_SCENARIOS,
      ACHIEVE_HORIZON: ACHIEVE_HORIZON
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
