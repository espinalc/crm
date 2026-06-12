-- Usuarios del sistema
CREATE TABLE users (
    id            INTEGER  PRIMARY KEY AUTOINCREMENT,
    name          TEXT     NOT NULL,
    email         TEXT     NOT NULL UNIQUE,
    password_hash TEXT     NOT NULL,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tokens JWT de refresco (sesión persistente)
CREATE TABLE refresh_tokens (
    id         INTEGER  PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT     NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tokens de recuperación de contraseña
CREATE TABLE password_reset_tokens (
    id         INTEGER  PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT     NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    used       INTEGER  DEFAULT 0 CHECK(used IN (0,1)),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Organizaciones / empresas
CREATE TABLE organizations (
    id         INTEGER  PRIMARY KEY AUTOINCREMENT,
    name       TEXT     NOT NULL,
    address    TEXT,
    owner_id   INTEGER  REFERENCES users(id) ON DELETE SET NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Personas / contactos
CREATE TABLE persons (
    id              INTEGER  PRIMARY KEY AUTOINCREMENT,
    name            TEXT     NOT NULL,
    organization_id INTEGER  REFERENCES organizations(id) ON DELETE SET NULL,
    email           TEXT,
    phone           TEXT,
    owner_id        INTEGER  REFERENCES users(id) ON DELETE SET NULL,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Actividades: visitas, llamadas, tareas...
CREATE TABLE activities (
    id               INTEGER  PRIMARY KEY AUTOINCREMENT,
    type             TEXT     NOT NULL CHECK(type IN ('visit','call','task','email','other')),
    title            TEXT,
    description      TEXT,
    scheduled_at     DATETIME NOT NULL,
    duration_minutes INTEGER  DEFAULT 30,
    status           TEXT     DEFAULT 'scheduled' CHECK(status IN ('scheduled','completed','cancelled')),
    person_id        INTEGER  REFERENCES persons(id) ON DELETE SET NULL,
    organization_id  INTEGER  REFERENCES organizations(id) ON DELETE SET NULL,
    owner_id         INTEGER  REFERENCES users(id) ON DELETE SET NULL,
    created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices para consultas frecuentes (calendario y listados)
CREATE INDEX idx_activities_scheduled ON activities(scheduled_at);
CREATE INDEX idx_activities_owner     ON activities(owner_id);
CREATE INDEX idx_activities_person    ON activities(person_id);
CREATE INDEX idx_persons_organization ON persons(organization_id);
CREATE INDEX idx_persons_owner        ON persons(owner_id);
CREATE INDEX idx_organizations_owner  ON organizations(owner_id);

-- Vista: próxima actividad por persona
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

-- Vista: próxima actividad por organización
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

-- Vista: número de personas por organización
CREATE VIEW persons_count_per_organization AS
SELECT
    organization_id,
    COUNT(*) AS persons_count
FROM persons
GROUP BY organization_id;
