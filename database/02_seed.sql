INSERT INTO empresas (id, nombre) VALUES (1, 'VYRALEX Demo - Datos ficticios') ON CONFLICT DO NOTHING;
INSERT INTO roles (nombre) VALUES ('Administrador'), ('Marketing'), ('Ventas'), ('Gerencia') ON CONFLICT DO NOTHING;
INSERT INTO canales_marketing (nombre) VALUES ('Sitio web'), ('Correo'), ('Evento') ON CONFLICT DO NOTHING;
INSERT INTO etapas_comerciales (nombre, orden) VALUES ('Nuevo', 1), ('Calificado', 2), ('Propuesta', 3), ('Ganado', 4) ON CONFLICT DO NOTHING;

-- Usuario de demostración únicamente. Cambiar la contraseña antes de cualquier uso real.
INSERT INTO usuarios (empresa_id, nombre, email, password_hash, rol_id)
SELECT 1, 'Administrador Demo', 'admin.demo@vyralex.local', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', id
FROM roles WHERE nombre = 'Administrador'
ON CONFLICT (email) DO NOTHING;

