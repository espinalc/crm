require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const { initDB } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth',          require('./routes/auth'));
app.use('/api/users',         require('./routes/users'));
app.use('/api/persons',       require('./routes/persons'));
app.use('/api/organizations', require('./routes/organizations'));
app.use('/api/activities',    require('./routes/activities'));
app.use('/api/uploads',       require('./routes/uploads'));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// En producción sirve el build del frontend
if (process.env.NODE_ENV === 'production') {
  const PUBLIC = path.join(__dirname, '..', 'public');
  app.use(express.static(PUBLIC));
  app.get('*', (_req, res) => res.sendFile(path.join(PUBLIC, 'index.html')));
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3000;
initDB();
app.listen(PORT, () => console.log(`CRM backend en puerto ${PORT}`));
