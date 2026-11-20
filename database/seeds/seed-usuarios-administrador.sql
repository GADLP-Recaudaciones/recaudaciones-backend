-- Crea o actualiza los usuarios administradores y les asigna el rol
-- ADMINISTRADOR. Puede ejecutarse varias veces.
BEGIN;

INSERT INTO seguridad.usuario (
  username,
  email,
  ci,
  estado,
  created_at,
  updated_at,
  deleted_at,
  _user_created
)
VALUES
  ('alvaro.choque',  'alvaro.choque@lapaz.gob.bo',  '123456',   'ACTIVO', now(), now(), NULL, NULL),
  ('missael.apaza',  'missael.apaza@lapaz.gob.bo',  '1234567',  'ACTIVO', now(), now(), NULL, NULL),
  ('ronald.quispe',   'ronald.quispe@lapaz.gob.bo',  '12345678', 'ACTIVO', now(), now(), NULL, NULL)
ON CONFLICT (username) DO UPDATE SET
  email = EXCLUDED.email,
  ci = EXCLUDED.ci,
  estado = 'ACTIVO',
  updated_at = now(),
  deleted_at = NULL;

INSERT INTO seguridad.rol (
  codigo,
  descripcion,
  estado,
  _user_created
)
VALUES (
  'ADMINISTRADOR',
  'Acceso administrativo completo al sistema.',
  'ACTIVO',
  (SELECT id
   FROM seguridad.usuario
   WHERE username = 'alvaro.choque'
     AND deleted_at IS NULL)
)
ON CONFLICT (codigo) DO UPDATE SET
  estado = 'ACTIVO',
  _deleted_at = NULL,
  _updated_at = now(),
  _user_update = EXCLUDED._user_created;

INSERT INTO seguridad.usuario_rol (
  usuario_id,
  rol_id,
  estado,
  _created_at,
  _updated_at,
  _user_created
)
SELECT
  u.id,
  r.id,
  'ACTIVO',
  now(),
  now(),
  (SELECT id
   FROM seguridad.usuario
   WHERE username = 'alvaro.choque'
     AND deleted_at IS NULL)
FROM seguridad.usuario u
CROSS JOIN seguridad.rol r
WHERE u.username IN ('alvaro.choque', 'missael.apaza', 'ronald.quispe')
  AND u.deleted_at IS NULL
  AND r.codigo = 'ADMINISTRADOR'
  AND r._deleted_at IS NULL
ON CONFLICT (usuario_id, rol_id) DO UPDATE SET
  estado = 'ACTIVO',
  _deleted_at = NULL,
  _updated_at = now(),
  _user_update = EXCLUDED._user_created;

COMMIT;
