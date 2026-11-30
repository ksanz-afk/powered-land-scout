-- Official-proposal fields (schema-change skill; both owners approve).
-- economics: capacity, capex, annual figures, jobs, community costs (planning estimates, USD millions)
-- timeline: phases with start/end months, first-power and full-build months
-- risks: [{risk, mitigation}]

alter table proposals
  add column economics jsonb not null default '{}',
  add column timeline jsonb not null default '{}',
  add column risks jsonb not null default '[]';
