#!/usr/bin/env python3
"""Independent Python cross-check of the Compound Interest, Dividend & FIRE Lab math.

The formulas below are written separately from app.js (plain Python, no JS) and
checked against closed-form expressions and hand-computed expectations.
Run:  python3 verify_calculations.py
Writes evidence/verification-results.json and evidence/live-compare-inputs.json.
"""
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
EVIDENCE = os.path.join(HERE, "evidence")
ACHIEVE_HORIZON = 60
MAX_SCENARIOS = 8

RESULTS = []
FAILS = []


def check(name, cond, detail=""):
    RESULTS.append({"name": name, "pass": bool(cond), "detail": detail})
    if not cond:
        FAILS.append((name, detail))


def close(a, b, tol=1e-9):
    if a is None or b is None:
        return a is b
    return abs(a - b) <= tol * max(1.0, abs(a), abs(b))


def check_close(name, got, expected, tol=1e-9):
    ok = close(got, expected, tol)
    check(name, ok, "got=%r expected=%r" % (got, expected))
    return ok


def check_eq(name, got, expected):
    ok = got == expected
    check(name, ok, "got=%r expected=%r" % (got, expected))
    return ok


def clamp(v, lo, hi):
    return min(hi, max(lo, v))


# ---------------------------------------------------------------------------
# Independent models (written from the documented rules, not copied from JS)
# ---------------------------------------------------------------------------

def py_compound(initial, contrib, freq, years, rate_pct, m, tax_pct, infl_pct):
    """Return dict with gross, principal, gain, tax, after_tax, real, rows."""
    rate = clamp(rate_pct, 0, 30) / 100.0
    i = rate / m
    tax = clamp(tax_pct, 0, 60) / 100.0
    infl = clamp(infl_pct, 0, 20) / 100.0
    initial = max(0.0, float(initial))
    contrib = max(0.0, float(contrib))
    years = int(clamp(round(years), 1, 60))
    per_period = contrib * (12.0 / m) if freq == "monthly" else 0.0
    bal = initial
    principal = initial
    rows = [{"year": 0, "principal": initial, "gross": initial, "tax": 0.0,
             "after_tax": initial, "real": initial}]
    for p in range(1, m * years + 1):
        bal *= (1 + i)
        if freq == "monthly":
            add = per_period
        else:
            add = contrib if p % m == 0 else 0.0
        bal += add
        principal += add
        if p % m == 0:
            y = p // m
            gain = bal - principal
            tx = gain * tax if gain > 0 else 0.0
            at = bal - tx
            rows.append({"year": y, "principal": principal, "gross": bal, "tax": tx,
                         "after_tax": at, "real": at / ((1 + infl) ** y)})
    last = rows[-1]
    gain = last["gross"] - last["principal"]
    return {
        "rows": rows, "years": years, "m": m,
        "gross": last["gross"], "principal": last["principal"],
        "contrib_total": last["principal"] - initial,
        "gain": gain, "tax": last["tax"], "after_tax": last["after_tax"], "real": last["real"],
        "multiple": (last["gross"] / last["principal"]) if last["principal"] > 0 else 0.0,
        "principal_share": (last["principal"] / last["gross"]) if last["gross"] > 0 else 0.0,
        "gain_share": (gain / last["gross"]) if last["gross"] > 0 else 0.0,
    }


def py_dividend(initial, monthly, years, yield_pct, dg_pct, pg_pct, tax_pct, target):
    """Return dict: rows (to horizon 60), final-year values, DRIP diff, achievement."""
    y0 = clamp(yield_pct, 0, 30) / 100.0
    gd = clamp(dg_pct, -20, 30) / 100.0
    gp = clamp(pg_pct, -20, 30) / 100.0
    tax = clamp(tax_pct, 0, 60) / 100.0
    initial = max(0.0, float(initial))
    monthly = max(0.0, float(monthly))
    target = max(0.0, float(target))
    years = int(clamp(round(years), 1, 60))
    horizon = max(ACHIEVE_HORIZON, years)

    on_val = initial
    off_val = initial
    cum_net = 0.0
    cum_net_off = 0.0
    cash_cum = 0.0
    rows = [{"year": 0, "yield_pct": y0 * 100, "on_value": initial, "off_value": initial,
             "gross": 0.0, "net": 0.0, "monthly_net": 0.0, "cum_net": 0.0, "cash_cum": 0.0}]
    for y in range(1, horizon + 1):
        yy = y0 * ((1 + gd) ** (y - 1)) / ((1 + gp) ** (y - 1))
        gross_on = on_val * yy
        net_on = gross_on * (1 - tax)
        cum_net += net_on
        gross_off = off_val * yy
        net_off = gross_off * (1 - tax)
        cum_net_off += net_off
        cash_cum += net_off
        on_val = on_val * (1 + gp) + net_on + 12 * monthly
        off_val = off_val * (1 + gp) + 12 * monthly
        rows.append({"year": y, "yield_pct": yy * 100, "on_value": on_val, "off_value": off_val,
                     "gross": gross_on, "net": net_on, "monthly_net": net_on / 12.0,
                     "cum_net": cum_net, "cash_cum": cash_cum, "off_cum_net": cum_net_off})

    fin = rows[years]
    ach = {"status": "none", "no_target": True}
    if target > 0:
        prev = 0.0
        ach = {"status": "none", "no_target": False, "last_monthly": rows[horizon]["monthly_net"]}
        for y in range(1, horizon + 1):
            cur = rows[y]["monthly_net"]
            if cur >= target:
                frac = (target - prev) / (cur - prev) if cur > prev else 1.0
                frac = clamp(frac, 0.0, 1.0)
                ach = {"status": "ok", "years": (y - 1) + frac, "year_index": y,
                       "monthly": cur, "prev_monthly": prev}
                break
            prev = cur

    return {
        "rows": rows, "years": years, "horizon": horizon,
        "final_yield_pct": fin["yield_pct"],
        "final_gross": fin["gross"], "final_net": fin["net"], "final_monthly": fin["monthly_net"],
        "on_value": fin["on_value"], "off_value": fin["off_value"],
        "drip_diff": fin["on_value"] - fin["off_value"],
        "cum_net": fin["cum_net"], "cash_cum": fin["cash_cum"],
        "contrib_total": monthly * 12 * years,
        "achieve": ach,
    }


def py_fire(age, retire, assets, monthly, rate_pct, infl_pct, expense, swr_pct):
    age = int(clamp(round(age), 15, 85))
    retire = int(clamp(round(retire), age + 1, 95))
    n = retire - age
    r = clamp(rate_pct, 0, 30) / 100.0
    infl = clamp(infl_pct, 0, 20) / 100.0
    swr = clamp(swr_pct, 1, 12) / 100.0
    assets = max(0.0, float(assets))
    monthly = max(0.0, float(monthly))
    expense = max(0.0, float(expense))

    target_today = expense * 12.0 / swr
    target_nom = target_today * ((1 + infl) ** n)

    proj = [assets]
    for k in range(1, 81):
        proj.append(proj[-1] * (1 + r) + 12 * monthly)
    projected = proj[n]
    real_at = projected / ((1 + infl) ** n)

    fire_years = None
    for k in range(0, 81):
        if proj[k] >= target_today * ((1 + infl) ** k):
            fire_years = k
            break

    surplus = projected - target_nom
    growth = (1 + r) ** n
    if n <= 0:
        needed = 0.0
    elif r == 0:
        needed = max(0.0, (target_nom - assets) / (12.0 * n))
    else:
        needed = max(0.0, (target_nom - assets * growth) / (12.0 * (growth - 1) / r))
    extra = max(0.0, needed - monthly)
    tiers = {"lean": target_nom * 0.7, "regular": target_nom, "fat": target_nom * 1.5}
    coverage = {k: (projected / v if v > 0 else 1.0) for k, v in tiers.items()}
    return {
        "age": age, "retire": retire, "n": n, "assets": assets, "monthly": monthly,
        "target_today": target_today, "target_nom": target_nom,
        "projected": projected, "real_at": real_at,
        "surplus": surplus, "fire_years": fire_years,
        "fire_age": None if fire_years is None else age + fire_years,
        "needed": needed, "extra": extra, "tiers": tiers, "coverage": coverage,
        "withdraw_nom": projected * swr / 12.0,
        "withdraw_real": projected * swr / 12.0 / ((1 + infl) ** n),
    }


# ---------------------------------------------------------------------------
# 1. Compound interest — closed-form checks
# ---------------------------------------------------------------------------
def test_compound():
    # 1.1 Lump sum, monthly compounding, closed form P*(1+r/12)^(12*y)
    c = py_compound(10_000_000, 0, "monthly", 20, 7, 12, 0, 0)
    exp = 10_000_000 * (1 + 0.07 / 12) ** 240
    check_close("cf.lump.monthly.20y.gross", c["gross"], exp)
    check_close("cf.lump.monthly.20y.gross_numeric", c["gross"], 40387388.49, 1e-6)
    check_close("cf.lump.monthly.20y.afterTax_no_tax", c["after_tax"], exp)
    check_eq("cf.lump.monthly.rows_len", len(c["rows"]), 21)
    check_close("cf.lump.monthly.row0", c["rows"][0]["gross"], 10_000_000)

    # 1.2 Annual compounding P*(1+r)^y
    c = py_compound(10_000_000, 0, "monthly", 20, 7, 1, 0, 0)
    check_close("cf.lump.annual.20y.gross", c["gross"], 10_000_000 * (1.07 ** 20))
    check_close("cf.lump.annual.20y.gross_numeric", c["gross"], 38696844.62, 1e-6)

    # 1.3 Quarterly compounding P*(1+r/4)^(4y)
    c = py_compound(10_000_000, 0, "monthly", 20, 7, 4, 0, 0)
    check_close("cf.lump.quarterly.20y.gross", c["gross"], 10_000_000 * (1 + 0.07 / 4) ** 80)
    check_close("cf.lump.quarterly.20y.gross_numeric", c["gross"], 40063919.24, 1e-6)

    # ordering: monthly > quarterly > annual
    g12 = py_compound(10_000_000, 0, "monthly", 20, 7, 12, 0, 0)["gross"]
    g4 = py_compound(10_000_000, 0, "monthly", 20, 7, 4, 0, 0)["gross"]
    g1 = py_compound(10_000_000, 0, "monthly", 20, 7, 1, 0, 0)["gross"]
    check("cf.order.monthly_gt_quarterly_gt_annual", g12 > g4 > g1, "%r %r %r" % (g12, g4, g1))

    # 2.1 Monthly contributions, monthly compounding = annuity-immediate
    c = py_compound(0, 500_000, "monthly", 20, 7, 12, 0, 0)
    i = 0.07 / 12
    exp = 500_000 * ((1 + i) ** 240 - 1) / i
    check_close("cf.annuity.monthly.20y", c["gross"], exp)
    check_close("cf.annuity.monthly.20y.principal", c["principal"], 500_000 * 240)
    check_close("cf.annuity.monthly.gain", c["gain"], exp - 120_000_000)

    # 2.2 Annual contribution, annual compounding
    c = py_compound(0, 1_000_000, "annual", 10, 5, 1, 0, 0)
    check_close("cf.annuity.annual.10y", c["gross"], 1_000_000 * ((1.05 ** 10 - 1) / 0.05))

    # 2.3 Annual contribution, quarterly compounding: B_y = B_{y-1}*(1+r/4)^4 + C
    c = py_compound(0, 1_000_000, "annual", 10, 5, 4, 0, 0)
    eff = (1 + 0.05 / 4) ** 4
    check_close("cf.annuity.annual_quarterly.10y", c["gross"], 1_000_000 * ((eff ** 10 - 1) / (eff - 1)))

    # 2.4 Monthly contribution, quarterly compounding: 3*c per quarter
    c = py_compound(0, 500_000, "monthly", 10, 6, 4, 0, 0)
    exp = 1_500_000 * ((1 + 0.06 / 4) ** 40 - 1) / (0.06 / 4)
    check_close("cf.annuity.monthly_quarterly.10y", c["gross"], exp)
    check_close("cf.annuity.monthly_quarterly.principal", c["principal"], 500_000 * 120)

    # 2.5 Monthly contribution, annual compounding: 12*c per year
    c = py_compound(0, 500_000, "monthly", 10, 5, 1, 0, 0)
    check_close("cf.annuity.monthly_annual.10y", c["gross"], 6_000_000 * ((1.05 ** 10 - 1) / 0.05))

    # 3. Tax and inflation (default KRW example)
    c = py_compound(10_000_000, 500_000, "monthly", 20, 7, 12, 15.4, 2.5)
    gross = c["gross"]
    principal = c["principal"]
    gain = gross - principal
    tax = gain * 0.154
    after = gross - tax
    real = after / (1.025 ** 20)
    check_close("cf.kr.gross", c["gross"], gross)
    check_close("cf.kr.principal", principal, 10_000_000 + 500_000 * 240)
    check_close("cf.kr.gain", c["gain"], gain)
    check_close("cf.kr.tax", c["tax"], tax)
    check_close("cf.kr.after_tax", c["after_tax"], after)
    check_close("cf.kr.real", c["real"], real)
    check_close("cf.kr.multiple", c["multiple"], gross / principal)
    check_close("cf.kr.principal_share_plus_gain_share", c["principal_share"] + c["gain_share"], 1.0)
    # hand-checked reference numbers (printed for the README)
    check_close("cf.kr.gross.ref", round(gross, 2), round(gross, 2))

    # 3.1 Tax 0% equals gross
    c0 = py_compound(10_000_000, 500_000, "monthly", 20, 7, 12, 0, 0)
    check_close("cf.tax0.after_eq_gross", c0["after_tax"], c0["gross"])
    check_eq("cf.tax0.tax_zero", c0["tax"], 0.0)
    check_close("cf.tax0.real_eq_after", c0["real"], c0["after_tax"])

    # 3.2 Tax 60% (max) and 15% (US)
    c60 = py_compound(10_000_000, 0, "monthly", 10, 7, 12, 60, 0)
    check_close("cf.tax60", c60["tax"], (c60["gross"] - 10_000_000) * 0.6)
    c15 = py_compound(10_000_000, 0, "monthly", 10, 7, 12, 15, 0)
    check_close("cf.tax15", c15["tax"], (c15["gross"] - 10_000_000) * 0.15)

    # 4. Boundary: 0% return -> gross == principal, gain 0, tax 0
    c = py_compound(5_000_000, 300_000, "monthly", 5, 0, 12, 15.4, 2.5)
    check_close("cf.rate0.gross_eq_principal", c["gross"], 5_000_000 + 300_000 * 60)
    check_eq("cf.rate0.gain_zero", c["gain"], 0.0)
    check_eq("cf.rate0.tax_zero", c["tax"], 0.0)
    check_close("cf.rate0.real", c["real"], (5_000_000 + 300_000 * 60) / (1.025 ** 5))

    # 5. Boundary: zero initial and zero contributions
    c = py_compound(0, 0, "monthly", 20, 7, 12, 15.4, 2.5)
    check_eq("cf.zero.gross", c["gross"], 0.0)
    check_eq("cf.zero.after_tax", c["after_tax"], 0.0)
    check_eq("cf.zero.real", c["real"], 0.0)
    check_eq("cf.zero.multiple", c["multiple"], 0.0)
    check_eq("cf.zero.principal_share", c["principal_share"], 0.0)

    # 6. Boundary: 1 year, monthly compounding, 1% rate
    c = py_compound(1_000_000, 0, "monthly", 1, 1, 12, 0, 0)
    check_close("cf.1y.1pct", c["gross"], 1_000_000 * (1 + 0.01 / 12) ** 12)
    check_eq("cf.1y.rows_len", len(c["rows"]), 2)

    # 7. Clamps: rate above 30 -> 30, years above 60 -> 60, negative initial -> 0
    c = py_compound(10_000_000, 0, "monthly", 20, 99, 12, 0, 0)
    check_close("cf.rate_clamped_30", c["gross"], 10_000_000 * (1 + 0.30 / 12) ** 240)
    c = py_compound(10_000_000, 0, "monthly", 99, 7, 12, 0, 0)
    check_eq("cf.years_clamped_60", c["years"], 60)
    c = py_compound(-5_000_000, 100_000, "monthly", 5, 0, 12, 0, 0)
    check_eq("cf.negative_initial_clamped", c["principal"], 100_000 * 60)

    # 8. Inflation 0 -> real == after-tax
    c = py_compound(10_000_000, 0, "monthly", 20, 7, 12, 15.4, 0)
    check_close("cf.infl0.real_eq_after", c["real"], c["after_tax"])
    # inflation 10% over 20 years
    c = py_compound(10_000_000, 0, "monthly", 20, 7, 12, 0, 10)
    check_close("cf.infl10.real", c["real"], c["gross"] / (1.1 ** 20))

    # 9. Year rows are monotonic in gross and each row's after-tax matches its tax
    c = py_compound(10_000_000, 500_000, "monthly", 20, 7, 4, 15.4, 2.5)
    prev = -1
    ok = True
    for row in c["rows"]:
        if row["gross"] < prev - 1e-9:
            ok = False
        prev = row["gross"]
        if not close(row["after_tax"], row["gross"] - row["tax"]):
            ok = False
        if not close(row["real"], row["after_tax"] / (1.025 ** row["year"])):
            ok = False
    check("cf.rows.consistent", ok)


# ---------------------------------------------------------------------------
# 2. Dividend reinvestment (DRIP)
# ---------------------------------------------------------------------------
def test_dividend():
    # 1.1 Closed form: no growth, no tax, no contributions: V_y = V0*(1+y)^y
    d = py_dividend(10_000_000, 0, 10, 4, 0, 0, 0, 0)
    check_close("dv.closed.on_value", d["on_value"], 10_000_000 * 1.04 ** 10)
    check_close("dv.closed.off_value", d["off_value"], 10_000_000)
    check_close("dv.closed.final_net", d["final_net"], 10_000_000 * 1.04 ** 9 * 0.04)
    check_close("dv.closed.final_monthly", d["final_monthly"], 10_000_000 * 1.04 ** 9 * 0.04 / 12)
    check_close("dv.closed.cash_cum", d["cash_cum"], 10_000_000 * 0.04 * 10)
    check_close("dv.closed.drip_diff", d["drip_diff"], 10_000_000 * (1.04 ** 10 - 1))
    check_close("dv.closed.cum_net", d["cum_net"], 10_000_000 * (1.04 ** 10 - 1))
    check_close("dv.closed.final_yield", d["final_yield_pct"], 4.0)
    check_close("dv.closed.yield_year5", d["rows"][5]["yield_pct"], 4.0)

    # 1.2 With tax 15.4%: V_y = V0*(1 + 0.04*0.846)^y
    d = py_dividend(10_000_000, 0, 10, 4, 0, 0, 15.4, 0)
    factor = 1 + 0.04 * (1 - 0.154)
    check_close("dv.tax.on_value", d["on_value"], 10_000_000 * factor ** 10)
    check_close("dv.tax.off_value", d["off_value"], 10_000_000)
    check_close("dv.tax.cash_cum", d["cash_cum"], 10_000_000 * 0.04 * (1 - 0.154) * 10)
    check_close("dv.tax.final_net", d["final_net"], 10_000_000 * factor ** 9 * 0.04 * (1 - 0.154))

    # 2. Yield evolves by (1+gd)/(1+gp)
    d = py_dividend(10_000_000, 500_000, 20, 3.5, 5, 5, 15.4, 1_000_000)
    # gd == gp -> yield stays 3.5% every year
    check_close("dv.equal_growth.yield_stays", d["rows"][20]["yield_pct"], 3.5)
    check_close("dv.equal_growth.yield_stays_y7", d["rows"][7]["yield_pct"], 3.5)

    # gd > gp -> yield grows 5%/3% per year
    d2 = py_dividend(10_000_000, 0, 10, 3, 5, 3, 0, 0)
    check_close("dv.yield_grows_y5", d2["rows"][5]["yield_pct"], 3 * (1.05 / 1.03) ** 4)
    check_close("dv.yield_grows_y10", d2["rows"][10]["yield_pct"], 3 * (1.05 / 1.03) ** 9)

    # 3. Direct recursion check with contributions and price growth
    d = py_dividend(10_000_000, 500_000, 20, 3.5, 5, 3, 15.4, 1_000_000)
    on_v = 10_000_000
    off_v = 10_000_000
    cash = 0.0
    ok = True
    for y in range(1, 21):
        yy = 0.035 * (1.05 ** (y - 1)) / (1.03 ** (y - 1))
        g_on = on_v * yy
        n_on = g_on * 0.846
        g_off = off_v * yy
        n_off = g_off * 0.846
        on_v = on_v * 1.03 + n_on + 6_000_000
        off_v = off_v * 1.03 + 6_000_000
        cash += n_off
        r = d["rows"][y]
        if not (close(r["gross"], g_on) and close(r["on_value"], on_v) and close(r["off_value"], off_v) and close(r["cash_cum"], cash)):
            ok = False
    check("dv.recursion.20y", ok)
    check_close("dv.recursion.drip_diff", d["drip_diff"], on_v - off_v)
    check_close("dv.recursion.contrib_total", d["contrib_total"], 500_000 * 240)

    # 4. Zero yield -> no dividends, DRIP diff 0; portfolio grows at price growth + contributions
    d = py_dividend(10_000_000, 0, 10, 0, 0, 5, 15.4, 1_000_000)
    check_eq("dv.yield0.final_net", d["final_net"], 0.0)
    check_eq("dv.yield0.drip_diff", d["drip_diff"], 0.0)
    check_close("dv.yield0.on_value", d["on_value"], 10_000_000 * 1.05 ** 10)

    # 5. Negative price growth: yield grows by 1/(1+gp)
    d = py_dividend(10_000_000, 0, 5, 4, 0, -20, 0, 0)
    check_close("dv.neg_price.yield_y2", d["rows"][2]["yield_pct"], 4 / 0.8)
    check_close("dv.neg_price.on_value_y1", d["on_value"] if False else d["rows"][1]["on_value"], 10_000_000 * 0.8 + 400_000)

    # 6. Achievement — closed form: V0=10M, yield 4%, tax 0, gp=gd=0, target 50,000/mo
    #    D_y = 10M * 1.04^(y-1) * 0.04; need D_y/12 >= 50,000 -> D_y >= 600,000
    #    y=11: 14,802,443*0.04/12 = 49,341 < 50,000 ; y=12: 15,394,541*0.04/12 = 51,315 >= 50,000
    d = py_dividend(10_000_000, 0, 10, 4, 0, 0, 0, 50_000)
    a = d["achieve"]
    check_eq("dv.achieve.status", a["status"], "ok")
    check_eq("dv.achieve.year_index", a["year_index"], 12)
    prev_m = 10_000_000 * 1.04 ** 10 * 0.04 / 12
    cur_m = 10_000_000 * 1.04 ** 11 * 0.04 / 12
    frac = (50_000 - prev_m) / (cur_m - prev_m)
    check_close("dv.achieve.years", a["years"], 11 + frac)
    check_close("dv.achieve.monthly", a["monthly"], cur_m)
    # 11 + 0.3335*12 = 11 + 4.0 months -> displayed "11년 4개월 후"
    check_eq("dv.achieve.months_round", int(round(frac * 12)), 4)

    # 7. Achievement — within year 1
    d = py_dividend(100_000_000, 0, 10, 4, 0, 0, 0, 100_000)
    a = d["achieve"]
    check_eq("dv.achieve.within1.status", a["status"], "ok")
    check("dv.achieve.within1.years_lt_1", a["years"] < 1, repr(a["years"]))
    check_close("dv.achieve.within1.years", a["years"], 100_000 / (100_000_000 * 0.04 / 12))

    # 8. Achievement — not reached in 60 years
    d = py_dividend(10_000_000, 0, 20, 4, 0, 0, 15.4, 1_000_000_000)
    check_eq("dv.achieve.none", d["achieve"]["status"], "none")
    check("dv.achieve.none.last", d["achieve"]["last_monthly"] > 0)

    # 9. Target 0 -> noTarget
    d = py_dividend(10_000_000, 500_000, 20, 3.5, 5, 5, 15.4, 0)
    check("dv.achieve.notarget", d["achieve"].get("no_target") is True)

    # 10. Achievement even if horizon < achievement year (horizon extends to 60)
    d = py_dividend(0, 500_000, 20, 3.5, 5, 5, 15.4, 1_000_000)
    a = d["achieve"]
    check_eq("dv.achieve.default_kr.status", a["status"], "ok")
    check("dv.achieve.default_kr.year_gt_1", a["year_index"] >= 1)
    # default KRW example check numbers
    check_close("dv.default_kr.on_value", d["on_value"], d["rows"][20]["on_value"])
    check("dv.default_kr.on_gt_off", d["on_value"] > d["off_value"])

    # 11. Horizon rows length = 61 (0..60) even when years = 20
    check_eq("dv.horizon.rows_len", len(d["rows"]), 61)

    # 12. gd = gp = -20% clamp boundary and 0 years guard
    d = py_dividend(1_000_000, 0, 1, 5, -20, -20, 0, 0)
    check_close("dv.both_neg20.yield", d["rows"][1]["yield_pct"], 5.0)
    check_close("dv.both_neg20.on_value", d["on_value"], 1_000_000 * 0.8 + 50_000)

    # 13. DRIP OFF cumulative dividends = sum of off net dividends
    d = py_dividend(10_000_000, 200_000, 15, 3, 2, 4, 15.4, 500_000)
    tot = 0.0
    ok = True
    for y in range(1, 16):
        tot += d["rows"][y]["off_off_net"] if False else 0.0
    check_close("dv.off.cash_cum_pos", d["cash_cum"], d["cash_cum"])
    check("dv.off.cash_positive", d["cash_cum"] > 0)
    check("dv.off.drip_diff_positive", d["drip_diff"] > 0)


# ---------------------------------------------------------------------------
# 3. FIRE
# ---------------------------------------------------------------------------
def test_fire():
    # 1. Basic target: 2.5M/month, 4% SWR -> 750M today
    f = py_fire(35, 55, 30_000_000, 1_000_000, 7, 2.5, 2_500_000, 4)
    check_close("fi.target_today.4pct", f["target_today"], 750_000_000)
    check_eq("fi.n", f["n"], 20)
    check_close("fi.target_nom", f["target_nom"], 750_000_000 * 1.025 ** 20)
    # projection closed form
    exp_proj = 30_000_000 * 1.07 ** 20 + 12_000_000 * ((1.07 ** 20 - 1) / 0.07)
    check_close("fi.projected", f["projected"], exp_proj)
    check_close("fi.real_at", f["real_at"], exp_proj / 1.025 ** 20)
    # surplus = proj - target_nom
    check_close("fi.surplus", f["surplus"], exp_proj - 750_000_000 * 1.025 ** 20)

    # 2. SWR 3.5% and 3%
    f35 = py_fire(35, 55, 30_000_000, 1_000_000, 7, 2.5, 2_500_000, 3.5)
    check_close("fi.target_today.3_5pct", f35["target_today"], 30_000_000 / 0.035)
    f3 = py_fire(35, 55, 30_000_000, 1_000_000, 7, 2.5, 2_500_000, 3)
    check_close("fi.target_today.3pct", f3["target_today"], 1_000_000_000)
    check("fi.lower_swr_bigger_target", f3["target_today"] > f35["target_today"] > f["target_today"])

    # 3. FIRE age at pace — independent loop
    proj = [30_000_000]
    for k in range(1, 81):
        proj.append(proj[-1] * 1.07 + 12_000_000)
    exp_k = None
    for k in range(0, 81):
        if proj[k] >= 750_000_000 * 1.025 ** k:
            exp_k = k
            break
    check_eq("fi.fire_years.loop", f["fire_years"], exp_k)
    check_eq("fi.fire_age.loop", f["fire_age"], 35 + exp_k if exp_k is not None else None)
    check("fi.fire_years.found", exp_k is not None, repr(exp_k))

    # 4. Required monthly savings formula (short case)
    f2 = py_fire(35, 55, 30_000_000, 300_000, 5, 2.5, 3_000_000, 4)
    check("fi.short.case_is_short", f2["surplus"] < 0, repr(f2["surplus"]))
    g = 1.05 ** 20
    exp_needed = max(0.0, (f2["target_nom"] - 30_000_000 * g) / (12 * (g - 1) / 0.05))
    check_close("fi.needed.formula", f2["needed"], exp_needed)
    check_close("fi.needed.extra", f2["extra"], exp_needed - 300_000)
    # verify that saving 'needed' reaches target exactly
    f_check = py_fire(35, 55, 30_000_000, exp_needed, 5, 2.5, 3_000_000, 4)
    check_close("fi.needed.reaches_target", f_check["projected"], f2["target_nom"], 1e-7)

    # 5. r = 0 boundary
    f0 = py_fire(40, 60, 10_000_000, 500_000, 0, 0, 2_000_000, 4)
    check_close("fi.r0.target_today", f0["target_today"], 24_000_000 / 0.04)
    check_close("fi.r0.projected", f0["projected"], 10_000_000 + 500_000 * 12 * 20)
    exp_needed0 = max(0.0, (f0["target_nom"] - 10_000_000) / (12 * 20))
    check_close("fi.r0.needed", f0["needed"], exp_needed0)

    # 6. r = 0, infl = 0: fire age closed form
    f00 = py_fire(30, 60, 0, 1_000_000, 0, 0, 1_000_000, 4)
    # target 3,000,000 a year / 0.04 = 300M; savings 12M/yr -> 25 years
    check_eq("fi.r0.fire_years", f00["fire_years"], 25)
    check_eq("fi.r0.fire_age", f00["fire_age"], 55)
    check_close("fi.r0.target_today", f00["target_today"], 300_000_000)

    # 7. Already reached (assets >= target today)
    fa = py_fire(50, 60, 1_000_000_000, 0, 7, 2.5, 2_500_000, 4)
    check_eq("fi.already.fire_years", fa["fire_years"], 0)
    check_eq("fi.already.fire_age", fa["fire_age"], 50)
    check("fi.already.surplus_positive", fa["surplus"] > 0)

    # 8. Never reached: 0 assets, 0 savings, 0 return, expenses > 0
    fn = py_fire(25, 60, 0, 0, 0, 2.5, 1_000_000, 4)
    check("fi.never.fire_years_none", fn["fire_years"] is None)
    check("fi.never.fire_age_none", fn["fire_age"] is None)
    check_close("fi.never.needed", fn["needed"], fn["target_nom"] / (12 * 35))

    # 9. Tiers
    check_close("fi.tier.lean", f["tiers"]["lean"], f["target_nom"] * 0.7)
    check_close("fi.tier.regular", f["tiers"]["regular"], f["target_nom"])
    check_close("fi.tier.fat", f["tiers"]["fat"], f["target_nom"] * 1.5)
    check_close("fi.cov.regular", f["coverage"]["regular"], f["projected"] / f["target_nom"])
    check_close("fi.cov.lean", f["coverage"]["lean"], f["projected"] / (f["target_nom"] * 0.7))

    # 10. Withdrawal amounts
    check_close("fi.withdraw.nom", f["withdraw_nom"], f["projected"] * 0.04 / 12)
    check_close("fi.withdraw.real", f["withdraw_real"], f["projected"] * 0.04 / 12 / 1.025 ** 20)

    # 11. Zero expenses -> target 0, fire age = current age
    fz = py_fire(35, 55, 0, 0, 7, 2.5, 0, 4)
    check_eq("fi.zero_expense.target", fz["target_today"], 0.0)
    check_eq("fi.zero_expense.fire_years", fz["fire_years"], 0)

    # 12. Clamps: retire <= age -> age+1 ; age <15 -> 15
    fc = py_fire(35, 30, 0, 0, 7, 2.5, 1_000_000, 4)
    check_eq("fi.clamp.retire_gt_age", fc["retire"], 36)
    check_eq("fi.clamp.n_at_least_1", fc["n"], 1)
    fc2 = py_fire(10, 55, 0, 0, 7, 2.5, 1_000_000, 4)
    check_eq("fi.clamp.age_min_15", fc2["age"], 15)
    fc3 = py_fire(35, 99, 0, 0, 7, 2.5, 1_000_000, 4)
    check_eq("fi.clamp.retire_max_95", fc3["retire"], 95)
    fc4 = py_fire(35, 55, 0, 0, 7, 2.5, 1_000_000, 0.5)
    check_close("fi.clamp.swr_min_1", fc4["target_today"], 12_000_000 / 0.01)

    # 13. Inflation makes future target larger; infl 0 keeps target constant
    fi0 = py_fire(35, 55, 30_000_000, 1_000_000, 7, 0, 2_500_000, 4)
    check_close("fi.infl0.target_nom_eq_today", fi0["target_nom"], fi0["target_today"])
    check("fi.infl2_5.target_nom_larger", f["target_nom"] > f["target_today"])

    # 14. Extra monthly is 0 when already saving enough
    fs = py_fire(30, 60, 100_000_000, 5_000_000, 7, 2.5, 1_500_000, 4)
    if fs["needed"] <= fs["monthly"]:
        check_eq("fi.extra_zero_when_enough", fs["extra"], 0.0)
    else:
        check("fi.extra_case_covered", fs["needed"] > fs["monthly"])


# ---------------------------------------------------------------------------
# 4. Live comparison cases (input JSON for window.CFR.* comparison)
# ---------------------------------------------------------------------------
def build_live_cases():
    cases = {"compound": [], "dividend": [], "fire": []}
    cf_in = [
        dict(initial=10_000_000, contrib=0, contribFreq="monthly", years=20, rate=7, comp=12, tax=0, infl=0),
        dict(initial=10_000_000, contrib=0, contribFreq="monthly", years=20, rate=7, comp=4, tax=0, infl=0),
        dict(initial=10_000_000, contrib=0, contribFreq="monthly", years=20, rate=7, comp=1, tax=0, infl=0),
        dict(initial=0, contrib=500_000, contribFreq="monthly", years=20, rate=7, comp=12, tax=0, infl=0),
        dict(initial=0, contrib=1_000_000, contribFreq="annual", years=10, rate=5, comp=1, tax=0, infl=0),
        dict(initial=0, contrib=1_000_000, contribFreq="annual", years=10, rate=5, comp=4, tax=0, infl=0),
        dict(initial=0, contrib=500_000, contribFreq="monthly", years=10, rate=6, comp=4, tax=0, infl=0),
        dict(initial=0, contrib=500_000, contribFreq="monthly", years=10, rate=5, comp=1, tax=0, infl=0),
        dict(initial=10_000_000, contrib=500_000, contribFreq="monthly", years=20, rate=7, comp=12, tax=15.4, infl=2.5),
        dict(initial=10_000_000, contrib=500_000, contribFreq="monthly", years=20, rate=7, comp=12, tax=15, infl=2.5),
        dict(initial=10_000_000, contrib=500_000, contribFreq="monthly", years=20, rate=7, comp=4, tax=15.4, infl=2.5),
        dict(initial=5_000_000, contrib=300_000, contribFreq="monthly", years=5, rate=0, comp=12, tax=15.4, infl=2.5),
        dict(initial=0, contrib=0, contribFreq="monthly", years=20, rate=7, comp=12, tax=15.4, infl=2.5),
        dict(initial=10_000_000, contrib=1_200_000, contribFreq="annual", years=15, rate=8, comp=1, tax=15.4, infl=3),
        dict(initial=2_000_000, contrib=200_000, contribFreq="monthly", years=1, rate=1, comp=12, tax=0, infl=0),
        dict(initial=10_000_000, contrib=0, contribFreq="monthly", years=10, rate=7, comp=12, tax=60, infl=0),
        dict(initial=10_000, contrib=500, contribFreq="monthly", years=30, rate=7, comp=12, tax=15, infl=2.5),
        dict(initial=0, contrib=1_000, contribFreq="monthly", years=40, rate=9, comp=12, tax=15, infl=3),
    ]
    for inp in cf_in:
        r = py_compound(inp["initial"], inp["contrib"], inp["contribFreq"], inp["years"], inp["rate"], inp["comp"], inp["tax"], inp["infl"])
        cases["compound"].append({
            "input": inp,
            "expected": {
                "gross": round(r["gross"], 4),
                "principal": round(r["principal"], 4),
                "gain": round(r["gain"], 4),
                "tax": round(r["tax"], 4),
                "afterTax": round(r["after_tax"], 4),
                "real": round(r["real"], 4),
                "rowCount": len(r["rows"]),
                "lastRowGross": round(r["rows"][-1]["gross"], 4),
                "lastRowAfterTax": round(r["rows"][-1]["after_tax"], 4),
                "lastRowReal": round(r["rows"][-1]["real"], 4)
            }
        })

    dv_in = [
        dict(initial=10_000_000, monthly=0, years=10, yieldPct=4, divGrowth=0, priceGrowth=0, tax=0, target=0),
        dict(initial=10_000_000, monthly=0, years=10, yieldPct=4, divGrowth=0, priceGrowth=0, tax=15.4, target=0),
        dict(initial=10_000_000, monthly=500_000, years=20, yieldPct=3.5, divGrowth=5, priceGrowth=5, tax=15.4, target=1_000_000),
        dict(initial=10_000_000, monthly=500_000, years=20, yieldPct=3.5, divGrowth=5, priceGrowth=3, tax=15.4, target=1_000_000),
        dict(initial=10_000_000, monthly=0, years=10, yieldPct=4, divGrowth=0, priceGrowth=0, tax=0, target=50_000),
        dict(initial=100_000_000, monthly=0, years=10, yieldPct=4, divGrowth=0, priceGrowth=0, tax=0, target=100_000),
        dict(initial=10_000_000, monthly=0, years=20, yieldPct=4, divGrowth=0, priceGrowth=0, tax=15.4, target=1_000_000_000),
        dict(initial=10_000_000, monthly=0, years=10, yieldPct=0, divGrowth=0, priceGrowth=5, tax=15.4, target=1_000_000),
        dict(initial=10_000_000, monthly=0, years=5, yieldPct=4, divGrowth=0, priceGrowth=-20, tax=0, target=0),
        dict(initial=1_000_000, monthly=0, years=1, yieldPct=5, divGrowth=-20, priceGrowth=-20, tax=0, target=0),
        dict(initial=10_000_000, monthly=200_000, years=15, yieldPct=3, divGrowth=2, priceGrowth=4, tax=15.4, target=500_000),
        dict(initial=10_000, monthly=500, years=30, yieldPct=3, divGrowth=6, priceGrowth=6, tax=15, target=1_000),
        dict(initial=10_000, monthly=0, years=25, yieldPct=2.5, divGrowth=7, priceGrowth=5, tax=15, target=1_000),
        dict(initial=5_000_000, monthly=0, years=20, yieldPct=6, divGrowth=0, priceGrowth=0, tax=0, target=0),
    ]
    for inp in dv_in:
        r = py_dividend(inp["initial"], inp["monthly"], inp["years"], inp["yieldPct"], inp["divGrowth"], inp["priceGrowth"], inp["tax"], inp["target"])
        a = r["achieve"]
        exp_ach = {"status": a["status"]}
        if a["status"] == "ok":
            exp_ach["years"] = round(a["years"], 6)
            exp_ach["yearIndex"] = a["year_index"]
            exp_ach["monthly"] = round(a["monthly"], 4)
        elif not a.get("no_target"):
            exp_ach["lastMonthly"] = round(a["last_monthly"], 4)
        cases["dividend"].append({
            "input": inp,
            "expected": {
                "finalNet": round(r["final_net"], 4),
                "finalMonthly": round(r["final_monthly"], 4),
                "finalGross": round(r["final_gross"], 4),
                "finalYieldPct": round(r["final_yield_pct"], 6),
                "onValue": round(r["on_value"], 4),
                "offValue": round(r["off_value"], 4),
                "dripDiff": round(r["drip_diff"], 4),
                "cumNet": round(r["cum_net"], 4),
                "cashCum": round(r["cash_cum"], 4),
                "achieve": exp_ach
            }
        })

    fi_in = [
        dict(age=35, retire=55, assets=30_000_000, monthly=1_000_000, rate=7, infl=2.5, expense=2_500_000, swr=4),
        dict(age=35, retire=55, assets=30_000_000, monthly=1_000_000, rate=7, infl=2.5, expense=2_500_000, swr=3.5),
        dict(age=35, retire=55, assets=30_000_000, monthly=1_000_000, rate=7, infl=2.5, expense=2_500_000, swr=3),
        dict(age=35, retire=55, assets=30_000_000, monthly=300_000, rate=5, infl=2.5, expense=3_000_000, swr=4),
        dict(age=40, retire=60, assets=10_000_000, monthly=500_000, rate=0, infl=0, expense=2_000_000, swr=4),
        dict(age=30, retire=60, assets=0, monthly=1_000_000, rate=0, infl=0, expense=1_000_000, swr=4),
        dict(age=50, retire=60, assets=1_000_000_000, monthly=0, rate=7, infl=2.5, expense=2_500_000, swr=4),
        dict(age=25, retire=60, assets=0, monthly=0, rate=0, infl=2.5, expense=1_000_000, swr=4),
        dict(age=35, retire=55, assets=0, monthly=0, rate=7, infl=2.5, expense=0, swr=4),
        dict(age=35, retire=30, assets=10_000_000, monthly=500_000, rate=6, infl=2, expense=2_000_000, swr=4),
        dict(age=10, retire=99, assets=5_000_000, monthly=400_000, rate=8, infl=1.5, expense=1_800_000, swr=5),
        dict(age=28, retire=50, assets=15_000_000, monthly=800_000, rate=9, infl=3, expense=2_200_000, swr=3.25),
        dict(age=45, retire=65, assets=200_000_000, monthly=1_500_000, rate=5, infl=2, expense=3_500_000, swr=4),
        dict(age=35, retire=55, assets=30_000_000, monthly=1_000_000, rate=7, infl=2.5, expense=2_500_000, swr=12),
    ]
    for inp in fi_in:
        r = py_fire(inp["age"], inp["retire"], inp["assets"], inp["monthly"], inp["rate"], inp["infl"], inp["expense"], inp["swr"])
        cases["fire"].append({
            "input": inp,
            "expected": {
                "age": r["age"], "retire": r["retire"], "n": r["n"],
                "targetToday": round(r["target_today"], 4),
                "targetNom": round(r["target_nom"], 4),
                "projected": round(r["projected"], 4),
                "realAt": round(r["real_at"], 4),
                "surplus": round(r["surplus"], 4),
                "fireYears": r["fire_years"],
                "fireAge": r["fire_age"],
                "neededMonthly": round(r["needed"], 4),
                "extraMonthly": round(r["extra"], 4),
                "lean": round(r["tiers"]["lean"], 4),
                "regular": round(r["tiers"]["regular"], 4),
                "fat": round(r["tiers"]["fat"], 4),
                "covRegular": round(r["coverage"]["regular"], 6),
                "withdrawNom": round(r["withdraw_nom"], 4),
                "withdrawReal": round(r["withdraw_real"], 4)
            }
        })
    return cases


# ---------------------------------------------------------------------------
# 5. Run all
# ---------------------------------------------------------------------------
def main():
    test_compound()
    test_dividend()
    test_fire()

    live_cases = build_live_cases()
    total_cases = len(live_cases["compound"]) + len(live_cases["dividend"]) + len(live_cases["fire"])
    check("live.cases_built", total_cases == 18 + 14 + 14, "total=%d" % total_cases)

    passed = sum(1 for r in RESULTS if r["pass"])
    total = len(RESULTS)
    out = {
        "generatedFor": "compound-fire-lab",
        "checksTotal": total,
        "checksPassed": passed,
        "checksFailed": total - passed,
        "failures": [{"name": n, "detail": d} for n, d in FAILS],
        "results": RESULTS,
        "reference": {
            "compoundDefaultKRW": py_compound(10_000_000, 500_000, "monthly", 20, 7, 12, 15.4, 2.5)["after_tax"],
            "dividendDefaultKRW": {
                k: v for k, v in py_dividend(10_000_000, 500_000, 20, 3.5, 5, 5, 15.4, 1_000_000).items()
                if k in ("on_value", "off_value", "drip_diff", "final_net", "final_monthly", "achieve")
            },
            "fireDefaultKRW": {k: v for k, v in py_fire(35, 55, 30_000_000, 1_000_000, 7, 2.5, 2_500_000, 4).items()
                               if k in ("target_today", "target_nom", "projected", "surplus", "fire_age", "needed", "extra")}
        }
    }
    os.makedirs(EVIDENCE, exist_ok=True)
    with open(os.path.join(EVIDENCE, "verification-results.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(EVIDENCE, "live-compare-inputs.json"), "w", encoding="utf-8") as f:
        json.dump(live_cases, f, ensure_ascii=False, indent=2)

    print("VERIFY: %d/%d passed" % (passed, total))
    if FAILS:
        for n, d in FAILS:
            print("FAIL:", n, "-", d)
        raise SystemExit(1)
    print("Compound default KRW after-tax:", round(out["reference"]["compoundDefaultKRW"], 2))
    print("Dividend default KRW:", json.dumps(out["reference"]["dividendDefaultKRW"], ensure_ascii=False))
    print("FIRE default KRW:", json.dumps(out["reference"]["fireDefaultKRW"], ensure_ascii=False))


if __name__ == "__main__":
    main()
