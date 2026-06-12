# CRM — Documentación general

## Estructura del proyecto

```
crm/
├── backend/    ← API REST (Node.js + Express + SQLite)
└── frontend/   ← Interfaz de usuario (pendiente)
```

---

## Stack tecnológico

| Capa | Tecnología |
|------|------------|
| Servidor | Node.js v24 + Express 4 |
| Base de datos | SQLite vía `node:sqlite` (nativo en Node 22+) |
| Autenticación | JWT (access token 15 min + refresh token 7 días) |
| Contraseñas | bcryptjs (hash + salt) |

---

## Arranque rápido

```powershell
cd backend
# 1. Copia el fichero de entorno y edita JWT_SECRET
copy .env.example .env

# 2. Instala dependencias (solo la primera vez)
npm install

# 3. Arranca en modo desarrollo
npm run dev
```

La base de datos `crm.db` se crea automáticamente en el primer arranque.
