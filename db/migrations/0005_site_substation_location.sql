-- Substation location for the satellite view (schema-change skill; both owners approve).
alter table sites
  add column substation_location geography(point, 4326);
