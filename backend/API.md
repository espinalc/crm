# CRM — Referencia de la API

**Base URL:** `http://localhost:3000/api`

Todas las rutas excepto `/auth/*` requieren cabecera:
```
Authorization: Bearer <access_token>
```

---

## Autenticación `/auth`

### POST `/auth/register`
Crea un nuevo usuario e inicia sesión automáticamente.

**Body**
```json
{ "name": "Juan", "email": "juan@ejemplo.com", "password": "mipassword" }
```
**Respuesta 201**
```json
{
  "access_token": "eyJ...",
  "user": { "id": 1, "name": "Juan", "email": "juan@ejemplo.com" }
}
```
**Errores**
- `400` — Faltan campos obligatorios
- `409` — El email ya está registrado

---

### POST `/auth/login`
Inicia sesión y devuelve los dos tokens.

**Body**
```json
{ "email": "juan@ejemplo.com", "password": "mipassword" }
```
**Respuesta 200**
```json
{
  "access_token": "eyJ...",
  "refresh_token": "a3f9bc...",
  "user": { "id": 1, "name": "Juan", "email": "juan@ejemplo.com", "created_at": "..." }
}
```
**Errores**
- `400` — Faltan campos
- `401` — Credenciales incorrectas

---

### POST `/auth/refresh`
Renueva el `access_token` usando el `refresh_token` (sin necesidad de reloguearse).

**Body**
```json
{ "refresh_token": "a3f9bc..." }
```
**Respuesta 200**
```json
{ "access_token": "eyJ..." }
```
**Errores**
- `401` — Token inválido o expirado (redirigir a login)

---

### POST `/auth/logout`
Invalida el `refresh_token` en la base de datos.

**Body**
```json
{ "refresh_token": "a3f9bc..." }
```
**Respuesta 200**
```json
{ "ok": true }
```

---

### POST `/auth/forgot-password`
Genera un token de reset (válido 1 hora). Siempre devuelve 200 para no revelar si el email existe.

> En desarrollo el token aparece en la consola del backend. En producción se enviará por email.

**Body**
```json
{ "email": "juan@ejemplo.com" }
```
**Respuesta 200**
```json
{ "ok": true }
```

---

### POST `/auth/reset-password`
Aplica la nueva contraseña usando el token de reset.

**Body**
```json
{ "token": "abc123...", "password": "nuevapassword" }
```
**Respuesta 200**
```json
{ "ok": true }
```
**Errores**
- `400` — Token inválido, expirado o ya usado

---

## Usuario autenticado `/users`

### GET `/users/me`
Devuelve el perfil del usuario autenticado.

**Respuesta 200**
```json
{ "id": 1, "name": "Juan", "email": "juan@ejemplo.com", "created_at": "2026-06-09T10:00:00" }
```

---

### PUT `/users/me`
Actualiza nombre o email del usuario autenticado. Solo se modifican los campos que se envíen.

**Body** *(todos opcionales)*
```json
{ "name": "Juan García", "email": "nuevo@email.com" }
```
**Respuesta 200** — Devuelve el usuario actualizado.

---

## Personas `/persons`

### GET `/persons`
Lista todas las personas con próxima actividad y nombre de organización.

**Respuesta 200**
```json
[
  {
    "id": 1,
    "name": "Ana García",
    "organization_id": 2,
    "organization_name": "Acme SL",
    "email": "ana@acme.com",
    "phone": "600000000",
    "owner_id": 1,
    "owner_name": "Juan",
    "next_activity_at": "2026-06-15 10:00:00",
    "next_activity_type": "visit",
    "next_activity_title": "Reunión de seguimiento",
    "created_at": "...",
    "updated_at": "..."
  }
]
```

---

### GET `/persons/:id`
Devuelve el detalle de una persona.

**Respuesta 200** — Mismo formato que el listado.
**Errores**
- `404` — No encontrado

---

### POST `/persons`
Crea una persona. El `owner_id` se asigna automáticamente al usuario autenticado.

**Body**
```json
{
  "name": "Ana García",
  "organization_id": 2,
  "email": "ana@acme.com",
  "phone": "600000000"
}
```
> `organization_id`, `email` y `phone` son opcionales.

**Respuesta 201**
```json
{ "id": 5 }
```

---

### PUT `/persons/:id`
Actualiza una persona. Solo se modifican los campos enviados.

**Body** *(todos opcionales)*
```json
{
  "name": "Ana García López",
  "organization_id": 3,
  "email": "ana@nueva.com",
  "phone": "611000000",
  "owner_id": 2
}
```
**Respuesta 200**
```json
{ "ok": true }
```

---

### DELETE `/persons/:id`
Elimina una persona. Sus actividades quedan con `person_id = NULL`.

**Respuesta 200**
```json
{ "ok": true }
```

---

## Organizaciones `/organizations`

### GET `/organizations`
Lista todas las organizaciones con conteo de personas y próxima actividad.

**Respuesta 200**
```json
[
  {
    "id": 2,
    "name": "Acme SL",
    "address": "Calle Mayor 1, Madrid",
    "owner_id": 1,
    "owner_name": "Juan",
    "persons_count": 3,
    "next_activity_at": "2026-06-15 10:00:00",
    "next_activity_type": "call",
    "next_activity_title": "Llamada trimestral",
    "created_at": "...",
    "updated_at": "..."
  }
]
```

---

### GET `/organizations/:id`
Devuelve el detalle de una organización.

**Respuesta 200** — Mismo formato que el listado.
**Errores**
- `404` — No encontrado

---

### POST `/organizations`
Crea una organización.

**Body**
```json
{ "name": "Acme SL", "address": "Calle Mayor 1, Madrid" }
```
> `address` es opcional.

**Respuesta 201**
```json
{ "id": 2 }
```

---

### PUT `/organizations/:id`
Actualiza una organización. Solo se modifican los campos enviados.

**Body** *(todos opcionales)*
```json
{ "name": "Acme SL Nueva", "address": "Calle Nueva 5", "owner_id": 2 }
```
**Respuesta 200**
```json
{ "ok": true }
```

---

### DELETE `/organizations/:id`
Elimina una organización. Las personas vinculadas quedan con `organization_id = NULL`.

**Respuesta 200**
```json
{ "ok": true }
```

---

## Actividades `/activities`

### GET `/activities`
Lista actividades con filtros opcionales. Diseñado para alimentar la vista de calendario.

**Query params** *(todos opcionales)*

| Parámetro | Tipo | Ejemplo | Descripción |
|-----------|------|---------|-------------|
| `from` | fecha | `2026-06-09` | Inicio del rango |
| `to` | fecha | `2026-06-15` | Fin del rango (inclusivo, hasta las 23:59) |
| `person_id` | número | `1` | Filtra por contacto |
| `organization_id` | número | `2` | Filtra por organización |

**Ejemplo — cargar semana para el calendario:**
```
GET /api/activities?from=2026-06-09&to=2026-06-15
```

**Respuesta 200**
```json
[
  {
    "id": 7,
    "type": "visit",
    "title": "Primera visita comercial",
    "description": "Presentar propuesta Q3",
    "scheduled_at": "2026-06-15T10:00:00",
    "duration_minutes": 60,
    "status": "scheduled",
    "person_id": 1,
    "person_name": "Ana García",
    "organization_id": 2,
    "organization_name": "Acme SL",
    "owner_id": 1,
    "owner_name": "Juan",
    "created_at": "...",
    "updated_at": "..."
  }
]
```

---

### GET `/activities/:id`
Devuelve el detalle de una actividad.

**Respuesta 200** — Mismo formato que el listado.
**Errores**
- `404` — No encontrado

---

### POST `/activities`
Crea una actividad. `owner_id` se asigna al usuario autenticado.

**Body**
```json
{
  "type": "visit",
  "title": "Primera visita comercial",
  "description": "Presentar propuesta Q3",
  "scheduled_at": "2026-06-15T10:00:00",
  "duration_minutes": 60,
  "person_id": 1,
  "organization_id": 2
}
```

| Campo | Obligatorio | Valores posibles |
|-------|-------------|-----------------|
| `type` | Sí | `visit` `call` `task` `email` `other` |
| `scheduled_at` | Sí | ISO 8601: `2026-06-15T10:00:00` |
| `duration_minutes` | No (default 30) | Número entero |
| `title` | No | Texto libre |
| `description` | No | Texto libre |
| `person_id` | No | ID de persona |
| `organization_id` | No | ID de organización |

**Respuesta 201**
```json
{ "id": 7 }
```

---

### PUT `/activities/:id`
Actualiza una actividad. Solo se modifican los campos enviados.

**Body** *(todos opcionales)*
```json
{
  "type": "call",
  "title": "Llamada de seguimiento",
  "scheduled_at": "2026-06-16T09:30:00",
  "duration_minutes": 30,
  "status": "completed",
  "person_id": 1,
  "organization_id": 2
}
```

| `status` | Significado |
|----------|-------------|
| `scheduled` | Programado (por defecto) |
| `completed` | Realizado |
| `cancelled` | Cancelado |

**Respuesta 200**
```json
{ "ok": true }
```

---

### DELETE `/activities/:id`
Elimina una actividad.

**Respuesta 200**
```json
{ "ok": true }
```

---

## Códigos de error comunes

| Código | Significado |
|--------|-------------|
| `400` | Body incorrecto o faltan campos obligatorios |
| `401` | Token ausente, inválido o expirado |
| `404` | Recurso no encontrado |
| `409` | Conflicto (ej. email duplicado en registro) |
| `500` | Error interno del servidor |

---

## Ciclo de vida del token

```
Login ──────────────────────────────────► access_token (15 min) + refresh_token (7 días)
                                                │
                                   access_token expira
                                                │
POST /auth/refresh  ◄──── refresh_token ────────┘
        │
        └──► nuevo access_token (otros 15 min)

POST /auth/logout ──► refresh_token borrado de BD ──► sesión cerrada
```
