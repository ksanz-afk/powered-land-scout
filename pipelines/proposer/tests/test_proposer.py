import unittest

from proposer import community_fit, load_economics, load_playbook, pick_issues, project_timeline, propose

COUNTY = {"fips": "00001", "name": "Test County", "state": "TX"}
VA = {"fips": "00002", "name": "Other County", "state": "VA"}
ISSUES = [
    {"id": "i1", "fips": "00001", "issue": "Water supply", "category": "water", "salience": 0.9, "is_sample": False},
    {"id": "i2", "fips": "00001", "issue": "Roads", "category": "infrastructure", "salience": 0.6, "is_sample": False},
    {"id": "i3", "fips": "00001", "issue": "Schools", "category": "education", "salience": 0.3, "is_sample": False},
]


def site(id_, score, water="low"):
    return {"id": id_, "fips": "00001", "name": f"Parcel {id_}", "score": score, "substation_kv": 345,
            "nearest_substation_km": 2.0, "acres": 300, "water_risk": water, "est_available_mw": 300,
            "is_sample": False}


class ProposerTests(unittest.TestCase):
    def setUp(self):
        self.playbook = load_playbook()

    def test_top_parcels_only_and_above_threshold(self):
        sites = [site("site-a", 90), site("site-b", 70), site("site-c", 65), site("site-d", 40)]
        out = propose([COUNTY], sites, ISSUES, [], self.playbook)
        self.assertEqual([p["site_id"] for p in out], ["site-a", "site-b"])

    def test_parcels_get_different_issue_pairs(self):
        out = propose([COUNTY], [site("site-a", 90), site("site-b", 80)], ISSUES, [], self.playbook)
        self.assertEqual(out[0]["issue_ids"], ["i1", "i2"])
        self.assertEqual(out[1]["issue_ids"], ["i2", "i3"])

    def test_title_combines_primary_and_secondary(self):
        out = propose([COUNTY], [site("site-a", 90)], ISSUES, [], self.playbook)
        self.assertEqual(out[0]["title"], "Water-positive campus with a county road fund")

    def test_high_water_risk_adds_cooling_commitment_and_reason(self):
        out = propose([COUNTY], [site("site-a", 90, water="high")], ISSUES[1:], [], self.playbook)  # no water issue
        rule = self.playbook["site_rules"]["high_water_risk_commitment"]
        self.assertIn(rule, out[0]["commitments"])
        self.assertTrue(any("water-stress" in r for r in out[0]["rationale"]))

    def test_concern_adds_commitment(self):
        sentiment = [{"fips": "00001", "top_concerns": ["noise"]}]
        out = propose([COUNTY], [site("site-a", 90)], ISSUES, sentiment, self.playbook)
        self.assertIn(self.playbook["concerns"]["noise"][0], out[0]["commitments"])

    def test_community_fit_is_share_of_top_issue_salience(self):
        self.assertEqual(community_fit(ISSUES[:2], ISSUES), round(100 * 1.5 / 1.8))
        self.assertEqual(pick_issues(ISSUES, 0), ISSUES[:2])


class EconomicsTests(unittest.TestCase):
    def setUp(self):
        self.out = propose([COUNTY], [site("site-a", 90)], ISSUES, [], load_playbook())[0]
        self.e = self.out["economics"]

    def test_capacity_is_limited_by_land_and_power(self):
        self.assertEqual(self.e["it_capacity_mw"], 220)  # 300 acres x 0.75, rounded down to 10

    def test_capex_parts_add_up(self):
        c = self.e["capex_musd"]
        self.assertAlmostEqual(c["building"] + c["power"] + c["land"] + c["community"], c["total"], delta=0.2)

    def test_community_costs_follow_commitments(self):
        self.assertEqual(len(self.e["commitment_costs"]), len(self.out["commitments"]))
        self.assertGreater(self.e["community_investment_musd"], 0)

    def test_texas_permits_faster_than_elsewhere(self):
        econ = load_economics()
        tx = project_timeline(COUNTY, 220, 90, econ)["first_power_month"]
        va = project_timeline(VA, 220, 90, econ)["first_power_month"]
        self.assertLess(tx, va)

    def test_risks_include_interconnection(self):
        self.assertTrue(any("Interconnection" in r["risk"] for r in self.out["risks"]))


class FitTests(unittest.TestCase):
    def test_fit_counts_issues_any_commitment_covers(self):
        # Water + roads paired; schools (salience 0.3) not covered -> 1.5 / 1.8
        out = propose([COUNTY], [site("site-a", 90)], ISSUES, [], load_playbook())[0]
        self.assertEqual(out["community_fit"], round(100 * 1.5 / 1.8))

    def test_concern_commitment_raises_fit_when_it_covers_an_issue(self):
        sentiment = [{"fips": "00001", "top_concerns": ["schools"]}]
        out = propose([COUNTY], [site("site-a", 90)], ISSUES, sentiment, load_playbook())[0]
        self.assertEqual(out["community_fit"], 100)


if __name__ == "__main__":
    unittest.main()
