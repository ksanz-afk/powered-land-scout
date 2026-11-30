-- Public-record context and provisional sentiment (schema-change skill; both owners approve).
-- counties.context: {flags: [...], events: [{date, event, source, url}]}
-- county_sentiment.basis: how the shares were derived (e.g. "reviewed comments" or "provisional, from public reporting")

alter table counties add column context jsonb not null default '{}';
alter table county_sentiment add column basis text;
