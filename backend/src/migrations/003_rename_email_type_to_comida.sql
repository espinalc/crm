-- Renombra el tipo 'email' a 'comida' en la tabla activities.
-- Las vistas que referencian 'activities' deben eliminarse antes del RENAME
-- (SQLite las valida y rechaza el DDL si la tabla referenciada no existe).

DROP VIEW IF EXISTS next_activity_per_person;
DROP VIEW IF EXISTS next_activity_per_organization;

DROP TABLE IF EXISTS activities_new;

CREATE TABLE activities_new (
    id               INTEGER  PRIMARY KEY AUTOINCREMENT,
    type             TEXT     NOT NULL CHECK(type IN ('visit','call','task','comida','other')),
    title            TEXT,
    description      TEXT,
    scheduled_at     DATETIME NOT NULL,
    duration_minutes INTEGER  DEFAULT 30,
    status           TEXT     DEFAULT 'scheduled' CHECK(status IN ('scheduled','completed','cancelled')),
    person_id        INTEGER  REFERENCES persons(id)       ON DELETE SET NULL,
    organization_id  INTEGER  REFERENCES organizations(id) ON DELETE SET NULL,
    owner_id         INTEGER  REFERENCES users(id)         ON DELETE SET NULL,
    color            TEXT     NOT NULL DEFAULT 'blue',
    created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO activities_new
SELECT id,
       CASE WHEN type = 'email' THEN 'comida' ELSE type END,
       title, description, scheduled_at, duration_minutes,
       status, person_id, organization_id, owner_id, color,
       created_at, updated_at
FROM activities;

DROP TABLE activities;
ALTER TABLE activities_new RENAME TO activities;

CREATE INDEX IF NOT EXISTS idx_activities_scheduled ON activities(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_activities_owner     ON activities(owner_id);
CREATE INDEX IF NOT EXISTS idx_activities_person    ON activities(person_id);

CREATE VIEW next_activity_per_person AS
SELECT
    p.id                AS person_id,
    MIN(a.scheduled_at) AS next_activity_at,
    a.type              AS next_activity_type,
    a.title             AS next_activity_title
FROM persons p
JOIN activities a ON a.person_id = p.id
WHERE a.status = 'scheduled'
  AND a.scheduled_at >= CURRENT_TIMESTAMP
GROUP BY p.id;

CREATE VIEW next_activity_per_organization AS
SELECT
    o.id                AS organization_id,
    MIN(a.scheduled_at) AS next_activity_at,
    a.type              AS next_activity_type,
    a.title             AS next_activity_title
FROM organizations o
JOIN activities a ON a.organization_id = o.id
WHERE a.status = 'scheduled'
  AND a.scheduled_at >= CURRENT_TIMESTAMP
GROUP BY o.id;
