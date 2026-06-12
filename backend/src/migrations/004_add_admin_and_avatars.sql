ALTER TABLE users   ADD COLUMN is_admin   INTEGER NOT NULL DEFAULT 0 CHECK(is_admin IN (0,1));
ALTER TABLE users   ADD COLUMN avatar_url TEXT;
ALTER TABLE persons ADD COLUMN avatar_url TEXT;

-- El primer usuario registrado se convierte en administrador
UPDATE users SET is_admin = 1 WHERE id = (SELECT MIN(id) FROM users);
