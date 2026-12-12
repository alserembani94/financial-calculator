#!/usr/bin/env python3
"""Golden cases for the retirement projection (spec #85 "Calculation module", #62, #65; ADR-0007).

Written from the spec, not from the app's TypeScript. Standard library only, no network, and
exact arithmetic throughout (integers and fractions, never floats for money):

- the dividend scenarios (lowest, median, highest of the years each record covers) and the
  inflation rate (compound average of DOSM's CPI) are worked out here from the data files in
  this folder, in whole basis points;
- each year's EPF comes from the Third Schedule's generating rule in verify-epf.py (Part A: band
  top x rate, rounded up to the ringgit; the RM1,700 wage floor), not from the app's tables;
- each year, at each age from now to 59:
      balance = (balance x (10000 + d) + contributions x (10000 + d/2)) / (10000 + i),
  rounded half up to the sen, where contributions are 12 months of EPF employee + employer,
  75% of it counted before 55 and 100% from 55;
- ringgit of the year = today's money x (1 + i)^years, rounded half up to the sen.

Run from anywhere:
    python3 -I docs/research/data/projection-golden.py           # print the cases as JSON
    python3 -I docs/research/data/projection-golden.py --write   # write tests/fixtures/projection-golden.json
    python3 -I docs/research/data/projection-golden.py --check   # exit 1 if the committed file differs

Regenerate only when the research or the rules change, and review the diff.
"""
import argparse
import importlib.util
import json
import math
import os
import sys
from decimal import ROUND_HALF_UP, Decimal as D, localcontext
from fractions import Fraction as Fr

HERE = os.path.dirname(os.path.abspath(__file__))
FIXTURE = os.path.join(HERE, "..", "..", "..", "tests", "fixtures", "projection-golden.json")

sys.dont_write_bytecode = True  # importing verify-epf.py leaves no __pycache__ in the repository
spec = importlib.util.spec_from_file_location("verify_epf", os.path.join(HERE, "verify-epf.py"))
verify_epf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verify_epf)

# The calendar year now and the rules year the cases are worked for. Fixed, so a new year or new
# rules in the app don't change the cases; the app's test passes both.
YEAR = 2026
RULES_YEAR = 2026
WAGE_FLOOR_RM = 1700  # Minimum Wages Order 2024 (P.U.(A) 376/2024), in force through 2026 (epf.md; v1-baseline.py)
RETIREMENT_AGE = 60
ALL_COUNTED_FROM = 55

AGES = [30, 54, 55, 57, 59]
SAVINGS_NOW = ["0", "45000"]
KINDS = ["conventional", "syariah"]
SALARIES = ["1500", "5000", "25000.50"]  # under the wage floor; 13% employer; above RM20,000


def load(name):
    with open(os.path.join(HERE, name)) as f:
        return json.load(f)


def sen(ringgit):
    """Ringgit as written ("25000.50") to whole sen."""
    value = D(ringgit) * 100
    assert value == value.to_integral_value(), ringgit
    return int(value)


def bp(percent):
    """A percentage as published to whole basis points, half up."""
    return int((D(str(percent)) * 100).quantize(D(1), rounding=ROUND_HALF_UP))


def half_up(x):
    """A non-negative fraction to the nearest whole number, halves up."""
    return math.floor(Fr(x) + Fr(1, 2))


def span(data):
    return range(data["coversYears"]["from"], data["coversYears"]["to"] + 1)


def scenarios(kind):
    data = load("epf-dividends.json")
    rates = sorted(
        bp(data["years"][str(y)][kind])
        for y in span(data)
        if data["years"].get(str(y), {}).get(kind) is not None
    )
    n = len(rates)
    median = rates[n // 2] if n % 2 else half_up(Fr(rates[n // 2 - 1] + rates[n // 2], 2))
    return {"lowest": rates[0], "median": median, "highest": rates[-1]}


def inflation():
    data = load("dosm-cpi.json")
    years = list(span(data))
    with localcontext() as ctx:
        ctx.prec = 60
        growth = D(1)
        for y in years:
            growth *= 1 + D(bp(data["annualInflationPercent"][str(y)]["rate"])) / 10000
        average = growth ** (D(1) / len(years)) - 1
        return int((average * 10000).quantize(D(1), rounding=ROUND_HALF_UP))


def tiers(year):
    data = load("epf-basic-savings-at-60.json")
    published = sorted(int(y) for y in data["basicByYearRM"])
    used = min(year, published[-1])
    return {
        "basic": {
            "amount": sen(str(data["basicByYearRM"][str(used)])),
            "year": used,
            "latestPublished": year > published[-1],
        },
        "adequate": sen(str(data["adequateRM"])),
        "enhanced": sen(str(data["enhancedRM"])),
    }


def epf_month(salary):
    """(employee, employer) a month in sen under 60: Part A with the wage floor."""
    employee, employer = verify_epf.contribution("A", D(salary), floor=WAGE_FLOOR_RM)
    return int(employee * 100), int(employer * 100)


def project(salary, age, savings_now, kind):
    rates, i, t = scenarios(kind), inflation(), tiers(YEAR)
    if age >= RETIREMENT_AGE:
        return {"reason": "age-60-or-over"}
    years = RETIREMENT_AGE - age
    month_ee, month_er = epf_month(salary)
    yearly = []
    for a in range(age, RETIREMENT_AGE):
        share = Fr(75, 100) if a < ALL_COUNTED_FROM else Fr(1)
        ee, er = 12 * month_ee * share, 12 * month_er * share
        assert ee.denominator == 1 and er.denominator == 1
        yearly.append((int(ee), int(er)))
    employee = sum(ee for ee, _ in yearly)
    employer = sum(er for _, er in yearly)

    def scenario(d):
        balance = savings_now
        path = [{"age": age, "amount": balance}]
        for k, (ee, er) in enumerate(yearly):
            exact = Fr(balance * (10000 + d) + (ee + er) * (10000 + Fr(d, 2)), 10000 + i)
            balance = half_up(exact)
            path.append({"age": age + k + 1, "amount": balance})
        return {
            "dividend": d,
            "todaysMoney": balance,
            "ringgitOfTheYear": half_up(balance * Fr(10000 + i, 10000) ** years),
            "parts": {
                "savingsNow": savings_now,
                "employee": employee,
                "employer": employer,
                "dividends": balance - savings_now - employee - employer,
            },
            "path": path,
        }

    result = {
        "low": scenario(rates["lowest"]),
        "median": scenario(rates["median"]),
        "high": scenario(rates["highest"]),
    }
    amounts = [s["todaysMoney"] for s in result.values()]
    basic = t["basic"]["amount"]
    side = (
        "above-all"
        if all(x >= basic for x in amounts)
        else "below-all"
        if all(x < basic for x in amounts)
        else "depends"
    )
    return {
        "reason": None,
        "years": years,
        "rulesYear": RULES_YEAR,
        "inflation": i,
        "scenarios": result,
        "side": side,
        "tiers": t,
    }


def golden():
    cases = []
    for age in AGES:
        for salary in SALARIES:
            for savings_now in SAVINGS_NOW:
                for kind in KINDS:
                    cases.append({
                        "age": age,
                        "salary": sen(salary),
                        "savingsNow": sen(savings_now),
                        "savings": kind,
                        "expected": project(salary, age, sen(savings_now), kind),
                    })
    return {
        "$comment": "Written by docs/research/data/projection-golden.py; do not edit by hand. Money in sen, rates in basis points.",
        "year": YEAR,
        "rulesYear": RULES_YEAR,
        "cases": cases,
    }


def dumps(data):
    """Compact JSON with one case a line, so a regenerated file's diff shows which cases moved."""
    one = lambda x: json.dumps(x, separators=(",", ":"))
    head = ",".join(f"{one(k)}:{one(v)}" for k, v in data.items() if k != "cases")
    cases = ",\n".join(one(c) for c in data["cases"])
    return f"{{{head},\"cases\":[\n{cases}\n]}}\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--write", action="store_true", help="write the fixture")
    group.add_argument("--check", action="store_true", help="exit 1 if the fixture differs")
    args = parser.parse_args()
    text = dumps(golden())
    if args.write:
        with open(FIXTURE, "w") as f:
            f.write(text)
        print(f"wrote {os.path.normpath(FIXTURE)}")
        return 0
    if args.check:
        with open(FIXTURE) as f:
            same = json.load(f) == json.loads(text)
        print("PASS  fixture matches" if same else "FAIL  fixture differs; run with --write and review the diff")
        return 0 if same else 1
    sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
