# CRM Backend — Documentación

## Índice

1. [Estructura de ficheros](#estructura-de-ficheros)
2. [Configuración](#configuración)
3. [Base de datos](#base-de-datos)
4. [Sistema de migraciones](#sistema-de-migraciones)
5. [Autenticación y JWT](#autenticación-y-jwt)
6. [API — Endpoints](#api--endpoints)
7. [Modelos de datos](#modelos-de-datos)

---

## Estructura de ficheros

```
backend/
├── .env                        ← Variables de entorno (no subir a git)
├── .env.example                ← Plantilla de variables de entorno
├── .gitignore
├── package.json
└── src/
    ├── index.js                ← Punto de entrada; monta Express y aplica migraciones
    ├── db.js                   ← Conexión a SQLite y runner de migraciones
    ├── migrations/
    │   └── 001_init.sql        ← Esquema inicial completo
    ├── middleware/
    │   └── auth.js             ← Middleware de validación JWT
    └── routes/
        ├── auth.js             ← Registro, login, refresh, logout, reset de contraseña
        ├── users.js            ← Perfil del usuario autenticado
        ├── persons.js          ← CRUD de contactos (personas)
        ├── organizations.js    ← CRUD de organizaciones / empresas
        └── activities.js       ← CRUD de actividades (visitas, llamadas...)
```

---

## Configuración

Copia `.env.example` a `.env` y rellena los valores:

```env
PORT=3000
JWT_SECRET=pon_aqui_una_cadena_larga_y_aleatoria
DB_PATH=./crm.db
```

| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| `PORT` | Puerto del servidor HTTP | `3000` |
| `JWT_SECRET` | Clave para firmar los JWT — **cámbiala siempre** | — |
| `DB_PATH` | Ruta al fichero SQLite | `./crm.db` |

---

## Base de datos

Motor: **SQLite** a través del módulo nativo `node:sqlite` (disponible sin instalación adicional en Node.js ≥ 22).

### Tablas

#### `users`
Usuarios del sistema.

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `id` | INTEGER PK | Auto-incremental |
| `name` | TEXT | Nombre del usuario |
| `email` | TEXT UNIQUE | Email (en minúsculas) |
| `password_hash` | TEXT | Hash bcrypt de la contraseña |
| `created_at` | DATETIME | Fecha de creación |
| `updated_at` | DATETIME | Última modificación |

#### `organizations`
Empresas u organizaciones.

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `id` | INTEGER PK | Auto-incremental |
| `name` | TEXT | Nombre de la organización |
| `address` | TEXT | Dirección |
| `owner_id` | INTEGER FK→users | Usuario propietario |
| `created_at` | DATETIME | — |
| `updated_at` | DATETIME | — |

#### `persons`
Contactos individuales.

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `id` | INTEGER PK | Auto-incremental |
| `name` | TEXT | Nombre completo |
| `organization_id` | INTEGER FK→organizations | Organización a la que pertenece |
| `email` | TEXT | Email de contacto |
| `phone` | TEXT | Teléfono |
| `owner_id` | INTEGER FK→users | Usuario propietario |
| `created_at` | DATETIME | — |
| `updated_at` | DATETIME | — |

#### `activities`
Visitas, llamadas, tareas y cualquier evento del calendario.

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `id` | INTEGER PK | Auto-incremental |
| `type` | TEXT | `visit` \| `call` \| `task` \| `email` \| `other` |
| `title` | TEXT | Título del evento |
| `description` | TEXT | Descripción libre |
| `scheduled_at` | DATETIME | Fecha y hora de inicio (ISO 8601) |
| `duration_minutes` | INTEGER | Duración en minutos (default 30) |
| `status` | TEXT | `scheduled` \| `completed` \| `cancelled` |
| `person_id` | INTEGER FK→persons | Contacto relacionado |
| `organization_id` | INTEGER FK→organizations | Organización relacionada |
| `owner_id` | INTEGER FK→users | Usuario propietario |
| `created_at` | DATETIME | — |
| `updated_at` | DATETIME | — |

#### `refresh_tokens`
Tokens de sesión persistente (parte del flujo JWT).

| Columna | Descripción |
|---------|-------------|
| `token_hash` | SHA-256 del token enviado al cliente |
| `expires_at` | Caducidad (7 días desde el login) |

#### `password_reset_tokens`
Tokens de recuperación de contraseña.

| Columna | Descripción |
|---------|-------------|
| `token_hash` | SHA-256 del token enviado al usuario |
| `expires_at` | Caducidad (1 hora) |
| `used` | 0 / 1 — el token se marca usado tras el reset |

### Vistas

| Vista | Descripción |
|-------|-------------|
| `next_activity_per_person` | Próxima actividad pendiente por persona |
| `next_activity_per_organization` | Próxima actividad pendiente por organización |
| `persons_count_per_organization` | Número de personas por organización |

Estas vistas se usan en los listados de personas y organizaciones para mostrar la columna **Próxima actividad** sin almacenar datos redundantes.

### Índices

```sql
idx_activities_scheduled  →  activities(scheduled_at)   -- consultas de calendario
idx_activities_owner      →  activities(owner_id)
idx_activities_person     →  activities(person_id)
idx_persons_organization  →  persons(organization_id)
idx_persons_owner         →  persons(owner_id)
idx_organizations_owner   →  organizations(owner_id)
```

---

## Sistema de migraciones

Cada vez que necesites modificar el esquema:

1. Crea un nuevo fichero en `src/migrations/` con nombre secuencial:
   ```
   002_add_notes_to_persons.sql
   003_add_tags.sql
   ```

2. Escribe los cambios SQL dentro (ALTER TABLE, nuevas tablas, etc.):
   ```sql
   ALTER TABLE persons ADD COLUMN notes TEXT;
   ```

3. Al arrancar, `db.js` detecta automáticamente qué migraciones no se han aplicado aún y las ejecuta en orden. El estado se guarda en la tabla `schema_migrations`.

> **No modifiques `001_init.sql` una vez en producción.** Cualquier cambio futuro va en un fichero nuevo.

---

## Autenticación y JWT

### Flujo de login

```
Cliente                          Servidor
  │                                  │
  │── POST /api/auth/login ─────────>│
  │                                  │  Verifica email + bcrypt
  │<─ { access_token, refresh_token }│
  │                                  │
  │── GET /api/persons               │
  │   Authorization: Bearer <access> │
  │<─ [lista de personas] ───────────│
  │                                  │
  │  (access_token caduca en 15 min) │
  │── POST /api/auth/refresh ────────│
  │   { refresh_token }              │  Verifica hash en DB
  │<─ { access_token } ─────────────│
```

- **Access token**: JWT firmado, caduca en **15 minutos**.
- **Refresh token**: cadena aleatoria (40 bytes hex), se guarda como hash SHA-256 en DB, caduca en **7 días**.
- El middleware `src/middleware/auth.js` protege todas las rutas excepto `/api/auth/*`.

### Recuperación de contraseña

```
POST /api/auth/forgot-password  →  genera token (1h), lo muestra en consola [DEV]
POST /api/auth/reset-password   →  valida token, actualiza hash de contraseña
```

> **Pendiente**: integrar un servicio de email (nodemailer, SendGrid, Resend...) para enviar el token al usuario en lugar de mostrarlo por consola.

---

## API — Endpoints

### Base URL
```
http://localhost:3000/api
```

### Autenticación

Todas las rutas excepto `/auth/*` requieren cabecera:
```
Authorization: Bearer <access_token>
```

---

### Auth  `/api/auth`

| Método | Ruta | Body | Descripción |
|--------|------|------|-------------|
| POST | `/register` | `{ name, email, password }` | Registra un nuevo usuario |
| POST | `/login` | `{ email, password }` | Login → devuelve tokens |
| POST | `/refresh` | `{ refresh_token }` | Renueva el access token |
| POST | `/logout` | `{ refresh_token }` | Invalida el refresh token |
| POST | `/forgot-password` | `{ email }` | Solicita reset de contraseña |
| POST | `/reset-password` | `{ token, password }` | Aplica el nuevo password |

**Ejemplo — login:**
```json
POST /api/auth/login
{ "email": "usuario@ejemplo.com", "password": "mipassword" }

→ 200
{
  "access_token": "eyJ...",
  "refresh_token": "a3f9...",
  "user": { "id": 1, "name": "Juan", "email": "usuario@ejemplo.com" }
}
```

---

### Usuarios  `/api/users`

| Método | Ruta | Body | Descripción |
|--------|------|------|-------------|
| GET | `/me` | — | Devuelve el perfil del usuario autenticado |
| PUT | `/me` | `{ name?, email? }` | Actualiza nombre o email |

---

### Personas  `/api/persons`

| Método | Ruta | Body | Descripción |
|--------|------|------|-------------|
| GET | `/` | — | Lista todas las personas con próxima actividad |
| GET | `/:id` | — | Detalle de una persona |
| POST | `/` | `{ name, organization_id?, email?, phone? }` | Crea un contacto |
| PUT | `/:id` | `{ name?, organization_id?, email?, phone?, owner_id? }` | Actualiza (campos opcionales) |
| DELETE | `/:id` | — | Elimina el contacto |

**Respuesta GET `/`:**
```json
[
  {
    "id": 1,
    "name": "Ana García",
    "organization_name": "Acme SL",
    "email": "ana@acme.com",
    "phone": "600000000",
    "owner_name": "Juan",
    "next_activity_at": "2026-06-15 10:00:00",
    "next_activity_type": "visit",
    "next_activity_title": "Reunión de seguimiento"
  }
]
```

---

### Organizaciones  `/api/organizations`

| Método | Ruta | Body | Descripción |
|--------|------|------|-------------|
| GET | `/` | — | Lista todas las organizaciones |
| GET | `/:id` | — | Detalle de una organización |
| POST | `/` | `{ name, address? }` | Crea una organización |
| PUT | `/:id` | `{ name?, address?, owner_id? }` | Actualiza |
| DELETE | `/:id` | — | Elimina |

**Respuesta GET `/`:**
```json
[
  {
    "id": 1,
    "name": "Acme SL",
    "address": "Calle Mayor 1, Madrid",
    "owner_name": "Juan",
    "persons_count": 3,
    "next_activity_at": "2026-06-15 10:00:00",
    "next_activity_type": "call"
  }
]
```

---

### Actividades  `/api/activities`

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/?from=&to=&person_id=&organization_id=` | Lista con filtros opcionales |
| GET | `/:id` | Detalle de una actividad |
| POST | `/` | Crea una actividad |
| PUT | `/:id` | Actualiza |
| DELETE | `/:id` | Elimina |

**Parámetros de filtro (GET /):**

| Parámetro | Ejemplo | Descripción |
|-----------|---------|-------------|
| `from` | `2026-06-09` | Fecha de inicio del rango |
| `to` | `2026-06-15` | Fecha de fin del rango |
| `person_id` | `1` | Filtra por contacto |
| `organization_id` | `2` | Filtra por organización |

**Ejemplo — crear visita:**
```json
POST /api/activities
{
  "type": "visit",
  "title": "Primera visita comercial",
  "scheduled_at": "2026-06-15T10:00:00",
  "duration_minutes": 60,
  "person_id": 1,
  "organization_id": 1
}

→ 201 { "id": 7 }
```

**Ejemplo — cargar semana para el calendario:**
```
GET /api/activities?from=2026-06-09&to=2026-06-15
```

---

## Scripts disponibles

```powershell
npm run dev    # Arranca con nodemon (recarga en cambios)
npm start      # Arranca en modo producción
```
