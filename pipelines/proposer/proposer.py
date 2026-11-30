"""Project proposer (owner: Kat).

Pairs a county's strongest parcels with what its residents care about, picks
commitments from the playbook, and explains the pairing. Rule-based so every
line traces back to site or community data.
"""
import json
from pathlib import Path

MI_PER_KM = 0.621371  # miles per km: distances are stored in km, shown in miles


def _miles(km):
    return "?" if km is None else f"{km * MI_PER_KM:.1f} mi"

PLAYBOOK_PATH = Path(__file__).with_name("playbook.json")
ECONOMICS_PATH = Path(__file__).with_name("economics.json")
MIN_SITE_SCORE = 55
PARCELS_PER_COUNTY = 2
MAX_COMMITMENTS = 5


def load_playbook(path=PLAYBOOK_PATH):
    return json.loads(Path(path).read_text())


def load_economics(path=ECONOMICS_PATH):
    return json.loads(Path(path).read_text())


def by_state(table, state):
    return table.get(state, table["default"])


def project_economics(site, county, commitments, playbook, econ):
    """Planning estimates for the proposal: capacity, capex, revenue, jobs, tax,
    community investment and payback. All figures in USD millions unless noted."""
    cap, cx, rev, loc = econ["capacity"], econ["capex"], econ["revenue"], econ["local"]
    acres = site.get("acres") or 0
    by_land = acres * cap["mw_per_acre"]
    proxy = site.get("est_available_mw") or by_land
    mw = int(min(by_land, proxy) // cap["round_to_mw"] * cap["round_to_mw"])
    mw = max(mw, cap["min_mw"])
    phase1 = int(round(mw * cap["phase1_share"] / cap["round_to_mw"]) * cap["round_to_mw"]) or mw

    building = mw * cx["building_musd_per_mw"]
    power = cx["substation_musd"] + (site.get("nearest_substation_km") or 0) * cx["line_musd_per_km"]
    land = acres * by_state(cx["land_usd_per_acre"], county["state"]) / 1e6
    costs = playbook["commitment_costs_musd"]
    upfront = sum(costs.get(c, {}).get("upfront", 0) for c in commitments)
    annual = sum(costs.get(c, {}).get("annual", 0) for c in commitments)
    total_capex = building + power + land + upfront

    revenue = mw * 1000 * rev["lease_usd_per_kw_month"] * 12 / 1e6
    opex = revenue * rev["opex_share_of_revenue"]
    ebitda = revenue - opex - annual
    years = econ["horizon_years"]
    r1 = lambda x: round(x, 1)
    return {
        "it_capacity_mw": mw,
        "phase1_mw": phase1,
        "capex_musd": {
            "total": r1(total_capex),
            "building": r1(building),
            "power": r1(power),
            "land": r1(land),
            "community": r1(upfront),
        },
        "annual_musd": {
            "revenue": r1(revenue),
            "operating_cost": r1(opex),
            "community": r1(annual),
            "ebitda": r1(ebitda),
            "local_tax": r1(total_capex * loc["tax_share_of_capex_per_year"]),
        },
        "payback_years": r1(total_capex / ebitda) if ebitda > 0 else None,
        "community_investment_musd": r1(upfront + annual * years),
        "community_share_of_revenue_pct": r1(100 * (upfront + annual * years) / (revenue * years)) if revenue else 0,
        "horizon_years": years,
        "jobs": {
            "construction_peak": int(round(mw * loc["construction_jobs_peak_per_mw"], -1)),
            "permanent": int(round(mw * loc["permanent_jobs_per_mw"])),
        },
        "commitment_costs": [
            {"commitment": c, "upfront_musd": costs.get(c, {}).get("upfront", 0),
             "annual_musd": costs.get(c, {}).get("annual", 0)}
            for c in commitments
        ],
        "local_equivalents": local_equivalents(mw, total_capex * loc["tax_share_of_capex_per_year"], commitments, playbook, econ),
        "basis": "Planning estimates, not quotes. Power is passed through to the tenant and excluded.",
        "assumptions": [
            f"Capacity: {cap['mw_per_acre']} MW of IT load per acre, capped by the substation's voltage class; "
            f"Phase 1 is {round(cap['phase1_share'] * 100)}% of the campus.",
            f"Building and electrical/mechanical fit-out: ${cx['building_musd_per_mw']:g}M per MW "
            f"(typical ${cx['building_range'][0]:g}-{cx['building_range'][1]:g}M); servers excluded.",
            f"Power infrastructure: ${cx['substation_musd']:g}M substation plus ${cx['line_musd_per_km'] / MI_PER_KM:.1f}M per mile of line "
            f"to the nearest substation.",
            f"Land: ${by_state(cx['land_usd_per_acre'], county['state']):,} per acre in {county['state']}.",
            f"Lease: ${rev['lease_usd_per_kw_month']}/kW-month (typical ${rev['lease_range'][0]}-{rev['lease_range'][1]}); "
            f"operating cost {round(rev['opex_share_of_revenue'] * 100)}% of revenue.",
            f"Local tax: {loc['tax_share_of_capex_per_year'] * 100:g}% of project cost per year, before abatements.",
            f"Jobs: {loc['construction_jobs_peak_per_mw']} construction workers per MW at peak, "
            f"{loc['permanent_jobs_per_mw']} permanent per MW.",
            "Community commitment costs are planning estimates per commitment; zero means covered elsewhere "
            "(e.g. grid upgrades in power infrastructure) or rate design rather than spending.",
        ],
    }


def local_equivalents(mw, local_tax_musd, commitments, playbook, econ):
    """Translate headline numbers into things residents recognize."""
    q = econ["equivalents"]
    out = [
        {"label": "teacher salaries a year", "value": int(round(local_tax_musd * 1e6 / q["teacher_salary_usd"], -1)),
         "from": "local tax"},
        {"label": "miles of road resurfaced a year", "value": int(round(local_tax_musd * 1e6 / q["road_resurface_usd_per_mile"])),
         "from": "local tax"},
    ]
    water_rule = playbook["site_rules"]["high_water_risk_commitment"]
    if water_rule in commitments:
        liters = mw * 1000 * 8760 * q["it_load_factor"] * q["evaporative_wue_l_per_kwh"]
        gallons = liters / 3.785
        homes = gallons / (q["household_gal_per_day"] * 365)
        out.append({"label": "households' yearly water use saved", "value": int(round(homes, -2)),
                    "from": f"near-zero-water cooling vs. evaporative (~{gallons / 1e6:,.0f}M gallons a year)"})
    return out


def commitment_category(commitment, playbook):
    for name, cat in playbook["categories"].items():
        if commitment in cat["commitments"]:
            return name
    for concern, items in playbook["concerns"].items():
        if commitment in items:
            return "concern:" + concern
    return "other"


def package_options(commitments, county_issues, sentiment, playbook):
    """Commitments the package builder can toggle: the proposal's own (selected),
    plus alternatives for the county's top issues and concerns."""
    costs = playbook["commitment_costs_musd"]
    pool = list(commitments)
    for issue in county_issues[:3]:
        pool += category(playbook, issue["category"])["commitments"]
    for concern in (sentiment or {}).get("top_concerns", [])[:2]:
        pool += concern_commitments(concern, playbook)[:2]
    seen, options = set(), []
    for c in pool:
        if c in seen:
            continue
        seen.add(c)
        options.append({"commitment": c, "category": commitment_category(c, playbook),
                        "upfront_musd": costs.get(c, {}).get("upfront", 0),
                        "annual_musd": costs.get(c, {}).get("annual", 0),
                        **({"cost_note": playbook["commitment_cost_notes"][c]}
                           if c in playbook.get("commitment_cost_notes", {}) else {}),
                        "selected": c in commitments})
    return options[:12]


def covered_issues(commitments, top_issues, playbook):
    """Top issues whose category at least one commitment answers."""
    cats = {commitment_category(c, playbook) for c in commitments}
    return [i for i in top_issues if i["category"] in cats]


def project_timeline(county, mw, phase1_mw, econ):
    t = econ["timeline_months"]
    site = t["site_control"]
    permits = by_state(t["studies_permits"], county["state"])
    p1 = t["phase1_construction"]
    p2 = t["phase2_construction"]
    first_power = site + permits + p1
    phases = [
        {"phase": "Site control and community engagement", "start_month": 0, "end_month": site},
        {"phase": "Interconnection studies and permits", "start_month": site, "end_month": site + permits},
        {"phase": f"Phase 1 construction ({phase1_mw} MW)", "start_month": site + permits, "end_month": first_power},
    ]
    if mw > phase1_mw:
        phases.append({"phase": f"Phase 2 build-out (to {mw} MW)", "start_month": first_power,
                       "end_month": first_power + p2})
    return {"phases": phases, "first_power_month": first_power,
            "full_build_month": phases[-1]["end_month"]}


def project_risks(site, sentiment, commitments, playbook):
    risks = []
    missing = [f["label"].lower() for f in (site.get("score_breakdown") or {}).values() if not f.get("known")]
    if missing:
        risks.append({"risk": "Site data not yet confirmed: " + ", ".join(missing) + ".",
                      "mitigation": "Confirm with utility, broadband and FEMA records before taking site control."})
    risks.append({"risk": f"Interconnection timing at the {site.get('substation_kv') or '?'} kV substation sets the first-power date.",
                  "mitigation": "File interconnection requests at site control; size Phase 1 to available capacity."})
    if site.get("water_risk") == "high":
        risks.append({"risk": "High baseline water stress.",
                      "mitigation": "Closed-loop or air-cooled design with near-zero water draw."})
    for concern in (sentiment or {}).get("top_concerns", [])[:2]:
        fix = next((c for c in concern_commitments(concern, playbook) if c in commitments), None)
        risks.append({"risk": f"Resident concern about {concern.lower()}.",
                      "mitigation": fix or "Address directly in public engagement and the benefits agreement."})
    return risks


def score_label(score):
    if score >= 75:
        return "Strong"
    if score >= 60:
        return "Promising"
    if score >= 45:
        return "Mixed"
    return "Challenging"


def clean(text):
    return text.replace("Sample: ", "").replace("Sample:", "").strip()


def lower_first(text):
    return text[:1].lower() + text[1:]


# Words residents use for a concern -> playbook category that answers it.
CONCERN_WORDS = {
    "water": "water", "drought": "water", "aquifer": "water",
    "road": "infrastructure", "traffic": "infrastructure",
    "school": "education", "education": "education",
    "job": "jobs", "work": "jobs", "employment": "jobs",
    "electric": "energy_costs", "rate": "energy_costs", "bill": "energy_costs", "energy": "energy_costs",
    "air": "health", "emission": "health", "health": "health",
    "housing": "housing", "rent": "housing",
    "safety": "public_safety", "fire": "public_safety",
    "environment": "environment", "habitat": "environment",
}


def concern_commitments(concern, playbook):
    """Commitments that answer a resident concern, from the concern list or its category."""
    key = concern.lower()
    if key in playbook["concerns"]:
        return playbook["concerns"][key]
    for word, cat in CONCERN_WORDS.items():
        if word in key:
            return playbook["categories"][cat]["commitments"]
    return []


def category(playbook, name):
    return playbook["categories"].get(name, playbook["categories"]["other"])


def pick_issues(issues, index):
    """First parcel gets issues 1-2, the second 2-3, so proposals differ."""
    if len(issues) <= 2:
        return issues[:2]
    return issues[index:index + 2] if index + 2 <= len(issues) else issues[-2:]


def build_commitments(site, paired, sentiment, playbook):
    out = []
    for issue in paired:
        out.extend(category(playbook, issue["category"])["commitments"][:2])
    concern_added = None
    for concern in (sentiment or {}).get("top_concerns", []):
        options = concern_commitments(concern, playbook)
        if options and not any(o in out for o in options):
            out.append(options[0])
            concern_added = (concern, options[0])
            break
    water_rule = playbook["site_rules"]["high_water_risk_commitment"]
    if site.get("water_risk") == "high" and water_rule not in out:
        out.insert(0, water_rule)
    seen, deduped = set(), []
    for c in out:
        if c not in seen:
            seen.add(c)
            deduped.append(c)
    return deduped[:MAX_COMMITMENTS], concern_added


def community_fit(paired, top_issues):
    total = sum(i["salience"] for i in top_issues)
    if total == 0:
        return 0
    return round(100 * sum(i["salience"] for i in paired) / total)


def propose_for_site(site, index, county, issues, sentiment, playbook, econ=None):
    paired = pick_issues(issues, index)
    if not paired:
        return None
    primary = category(playbook, paired[0]["category"])
    secondary = category(playbook, paired[1]["category"]) if len(paired) > 1 else None
    if secondary and secondary is not primary:
        title = f"{primary['headline']} with {secondary['with_phrase']}"
    else:
        title = primary["headline"]

    commitments, concern_added = build_commitments(site, paired, sentiment, playbook)
    fragments = [primary["pitch"]] + ([secondary["pitch"]] if secondary and secondary is not primary else [])
    pitch = " ".join(f.format(county=county["name"]) for f in fragments)

    rationale = [
        f"{site['name']} scores {site['score']} ({score_label(site['score']).lower()}): "
        f"{site.get('substation_kv') or '?'} kV substation {_miles(site.get('nearest_substation_km'))} away, "
        f"{site.get('acres') or '?'} acres."
    ]
    for issue in paired:
        first = category(playbook, issue["category"])["commitments"][0]
        rationale.append(
            f"Residents rank {lower_first(clean(issue['issue']))} as a top local issue "
            f"(salience {round(issue['salience'] * 100)}%). Commitment: {lower_first(first)}."
        )
    if concern_added:
        rationale.append(
            f"“{concern_added[0].capitalize()}” is one of the most-raised concerns about data centers here. "
            f"Commitment: {lower_first(concern_added[1])}."
        )
    water_rule = playbook["site_rules"]["high_water_risk_commitment"]
    water_explained = any(i["category"] == "water" for i in paired) or (concern_added and concern_added[1] == water_rule)
    if site.get("water_risk") == "high" and not water_explained:
        rationale.append("The parcel sits in a high water-stress area, so cooling is designed to use almost no water.")

    econ = econ or load_economics()
    economics = project_economics(site, county, commitments, playbook, econ)
    timeline = project_timeline(county, economics["it_capacity_mw"], economics["phase1_mw"], econ)
    risks = project_risks(site, sentiment, commitments, playbook)
    economics["package"] = {
        "options": package_options(commitments, issues, sentiment, playbook),
        "top_issues": [{"category": i["category"], "issue": clean(i["issue"]), "salience": i["salience"]}
                       for i in issues[:3]],
        "base": {"capex_ex_community_musd": round(economics["capex_musd"]["total"] - economics["capex_musd"]["community"], 1),
                 "revenue_musd": economics["annual_musd"]["revenue"],
                 "operating_cost_musd": economics["annual_musd"]["operating_cost"]},
    }
    return {
        "id": "prop-" + site["id"].removeprefix("site-"),
        "site_id": site["id"],
        "issue_ids": [i["id"] for i in paired],
        "title": title,
        "pitch": pitch,
        "commitments": commitments,
        "rationale": rationale,
        "community_fit": community_fit(covered_issues(commitments, issues[:3], playbook), issues[:3]),
        "economics": economics,
        "timeline": timeline,
        "risks": risks,
        "status": "draft",
        "is_sample": bool(site.get("is_sample") or any(i.get("is_sample") for i in paired)),
    }


def propose(counties, sites, issues, sentiment, playbook, econ=None):
    proposals = []
    for county in counties:
        fips = county["fips"]
        county_sites = sorted(
            (s for s in sites if s["fips"] == fips and s["score"] >= MIN_SITE_SCORE),
            key=lambda s: s["score"],
            reverse=True,
        )[:PARCELS_PER_COUNTY]
        county_issues = sorted((i for i in issues if i["fips"] == fips), key=lambda i: i["salience"], reverse=True)
        county_sentiment = next((s for s in sentiment if s["fips"] == fips), None)
        for index, site in enumerate(county_sites):
            p = propose_for_site(site, index, county, county_issues, county_sentiment, playbook, econ)
            if p:
                proposals.append(p)
    return proposals
