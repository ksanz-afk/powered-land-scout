// Mirrors db/migrations. Keep in sync via the schema-change skill.
// Geography columns are flattened to lat/lng for the app.

export type Fips = string;

export type CountyEvent = { date: string; event: string; source: string; url: string };

export type CountyContext = {
  flags: ("organized_opposition" | "litigation" | "moratorium_votes" | "permits_denied")[];
  events: CountyEvent[];
};

export type County = {
  fips: Fips;
  name: string;
  state: string;
  population: number | null;
  lat: number;
  lng: number;
  summary: string;
  context: CountyContext;
};

export type WaterRisk = "low" | "medium" | "high";

export type ScoreFactor = {
  label: string;
  value: string | number | boolean | null;
  normalized: number;
  weight: number;
  points: number;
  known: boolean;
};

export type Site = {
  id: string;
  fips: Fips;
  name: string;
  lat: number;
  lng: number;
  acres: number | null;
  nearest_substation_km: number | null;
  substation_kv: number | null;
  substation_lat?: number | null;
  substation_lng?: number | null;
  est_available_mw: number;
  fiber_km: number | null;
  water_risk: WaterRisk;
  zoning: string;
  score: number;
  score_breakdown: Record<string, ScoreFactor>;
  confidence: number;
  notes: string;
  is_sample: boolean;
};

export type Stance = "support" | "oppose" | "neutral" | "unrelated";

export type CommunitySignal = {
  id: string;
  fips: Fips;
  source: string;
  source_url: string | null;
  published_at: string | null;
  stance_on_dc: Stance;
  topic: string;
  /** Every topic the full comment covers (reviewed cases only). */
  topics?: string[];
  excerpt: string;
  /** Short key line from the full comment, when reviewed. */
  quote?: string;
  /** The line most relevant to each topic (water, jobs, housing, infrastructure). */
  quotes_by_topic?: Record<string, string>;
  is_sample: boolean;
};

export type CountySentiment = {
  fips: Fips;
  support_share: number;
  oppose_share: number;
  signal_count: number;
  top_concerns: string[];
  is_sample: boolean;
  basis?: string;
};

export type IssueCategory =
  | "infrastructure"
  | "education"
  | "water"
  | "energy_costs"
  | "jobs"
  | "health"
  | "environment"
  | "housing"
  | "public_safety"
  | "other";

export type CommunityIssue = {
  id: string;
  fips: Fips;
  issue: string;
  category: IssueCategory;
  salience: number;
  summary: string;
  signal_count: number;
  is_sample: boolean;
};

export type ProposalStatus = "draft" | "ready" | "archived";

export type ProposalEconomics = {
  it_capacity_mw: number;
  phase1_mw: number;
  capex_musd: { total: number; building: number; power: number; land: number; community: number };
  annual_musd: { revenue: number; operating_cost: number; community: number; ebitda: number; local_tax: number };
  payback_years: number | null;
  community_investment_musd: number;
  community_share_of_revenue_pct: number;
  horizon_years: number;
  jobs: { construction_peak: number; permanent: number };
  commitment_costs: { commitment: string; upfront_musd: number; annual_musd: number }[];
  basis: string;
  assumptions: string[];
  local_equivalents: { label: string; value: number; from: string }[];
  package: ProposalPackage;
};

export type PackageOption = {
  commitment: string;
  category: string;
  upfront_musd: number;
  annual_musd: number;
  selected: boolean;
  /** Where a commitment's cost lands when it isn't capital spending. */
  cost_note?: string;
};

export type ProposalPackage = {
  options: PackageOption[];
  top_issues: { category: string; issue: string; salience: number }[];
  base: { capex_ex_community_musd: number; revenue_musd: number; operating_cost_musd: number };
};

export type ProposalTimeline = {
  phases: { phase: string; start_month: number; end_month: number }[];
  first_power_month: number;
  full_build_month: number;
};

export type ProposalRisk = { risk: string; mitigation: string };

export type Proposal = {
  id: string;
  site_id: string;
  issue_ids: string[];
  title: string;
  pitch: string;
  commitments: string[];
  rationale: string[];
  community_fit: number;
  economics: ProposalEconomics;
  timeline: ProposalTimeline;
  risks: ProposalRisk[];
  status: ProposalStatus;
  is_sample: boolean;
};

export type EducationContent = {
  id: string;
  fips: Fips | null;
  topic: string;
  title: string;
  body: string;
  /** URL slug for the article page. */
  slug?: string;
  /** The resident question this article answers. */
  concern?: string;
  /** One-line summary shown on cards and under the title. */
  dek?: string;
  sections?: { heading: string; paragraphs: string[] }[];
  /** Questions residents can ask a developer. */
  ask?: string[];
  /** Words that route a resident's question to this article. */
  keywords?: string[];
  sources?: { label: string; url: string }[];
  is_sample: boolean;
};
