import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedSecurityData11794920000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO seguridad.usuario (
        username, email, ci, estado, created_at, updated_at, deleted_at, _user_created
      )
      VALUES
        ('alvaro.choque', 'alvaro.choque@lapaz.gob.bo', '123456', 'ACTIVO', now(), now(), NULL, NULL),
        ('missael.apaza', 'missael.apaza@lapaz.gob.bo', '1234567', 'ACTIVO', now(), now(), NULL, NULL),
        ('ronald.quispe', 'ronald.quispe@lapaz.gob.bo', '12345678', 'ACTIVO', now(), now(), NULL, NULL)
      ON CONFLICT (username) DO UPDATE SET
        email = EXCLUDED.email,
        ci = EXCLUDED.ci,
        estado = 'ACTIVO',
        updated_at = now(),
        deleted_at = NULL
    `);

    await queryRunner.query(`
      INSERT INTO seguridad.rol (codigo, descripcion, estado, _user_created)
      VALUES (
        'ADMINISTRADOR',
        'Acceso administrativo completo al sistema.',
        'ACTIVO',
        (
          SELECT id
          FROM seguridad.usuario
          WHERE username = 'alvaro.choque' AND deleted_at IS NULL
        )
      )
      ON CONFLICT (codigo) DO UPDATE SET
        estado = 'ACTIVO',
        _deleted_at = NULL,
        _updated_at = now(),
        _user_update = EXCLUDED._user_created
    `);

    await queryRunner.query(`
      INSERT INTO seguridad.modulo (
        nombre, codigo, descripcion, ruta, estado,
        created_at, updated_at, deleted_at, _user_created
      )
      SELECT
        seed.nombre, seed.codigo, seed.descripcion, seed.ruta, 'ACTIVO',
        now(), now(), NULL, actor.id
      FROM (
        VALUES
          ('Usuarios', 'USUARIOS', 'Administración de usuarios del sistema.', '/seguridad/usuarios'),
          ('Roles', 'ROLES', 'Roles funcionales y asignación de permisos.', '/seguridad/roles'),
          ('Módulos', 'MODULOS', 'Catálogo de módulos y rutas de navegación.', '/seguridad/modulos'),
          ('Permisos', 'PERMISOS', 'Catálogo de acciones autorizables.', '/seguridad/permisos'),
          ('Sesiones', 'SESIONES', 'Historial de accesos del usuario autenticado.', '/seguridad/sesiones'),
          ('Unidades Organizacionales', 'UNIDADES_ORGANIZACIONALES',
 'Administración de unidades organizacionales de la institución.',
 '/seguridad/unidades-organizacionales')
      ) AS seed(nombre, codigo, descripcion, ruta)
      CROSS JOIN (
        SELECT id FROM seguridad.usuario WHERE username = 'alvaro.choque' AND deleted_at IS NULL
      ) AS actor
      ON CONFLICT (codigo) DO UPDATE SET
        nombre = EXCLUDED.nombre,
        descripcion = EXCLUDED.descripcion,
        ruta = EXCLUDED.ruta,
        estado = 'ACTIVO',
        deleted_at = NULL,
        updated_at = now(),
        _user_update = EXCLUDED._user_created
    `);

    await queryRunner.query(`
      INSERT INTO seguridad.permiso (
        codigo, descripcion, estado, created_at, updated_at, deleted_at, _user_created
      )
      SELECT seed.codigo, seed.descripcion, 'ACTIVO', now(), now(), NULL, actor.id
      FROM (
        VALUES
          ('USUARIO_VER', 'Consultar el listado y detalle de usuarios.'),
          ('USUARIO_CREAR', 'Registrar usuarios en el sistema.'),
          ('USUARIO_EDITAR', 'Editar los datos de un usuario.'),
          ('USUARIO_ESTADO', 'Activar o desactivar usuarios.'),
          ('USUARIO_ASIGNAR_ROL', 'Asignar o retirar roles de un usuario.'),
          ('ROL_VER', 'Consultar roles y sus permisos.'),
          ('ROL_CREAR', 'Registrar roles.'),
          ('ROL_EDITAR', 'Editar roles.'),
          ('ROL_ESTADO', 'Activar o desactivar roles.'),
          ('ROL_ASIGNAR_PERMISO', 'Modificar la matriz de permisos de un rol.'),
          ('MODULO_VER', 'Consultar el catálogo de módulos.'),
          ('MODULO_CREAR', 'Registrar módulos.'),
          ('MODULO_EDITAR', 'Editar módulos.'),
          ('MODULO_ESTADO', 'Activar o desactivar módulos.'),
          ('PERMISO_VER', 'Consultar el catálogo de acciones autorizables.'),
          ('PERMISO_CREAR', 'Registrar permisos.'),
          ('PERMISO_EDITAR', 'Editar permisos.'),
          ('PERMISO_ESTADO', 'Activar o desactivar permisos.'),
          ('SESION_VER', 'Consultar el historial de sesiones propias.'),
          ('SESION_CERRAR', 'Cerrar sesiones propias.'),
          ('UNIDAD_ORGANIZACIONAL_VER', 'Consultar el listado y detalle de unidades organizacionales.'),
('UNIDAD_ORGANIZACIONAL_CREAR', 'Registrar unidades organizacionales.'),
('UNIDAD_ORGANIZACIONAL_EDITAR', 'Editar los datos de una unidad organizacional.'),
('UNIDAD_ORGANIZACIONAL_ESTADO', 'Activar o desactivar unidades organizacionales.'),
('UNIDAD_ORGANIZACIONAL_ELIMINAR', 'Eliminar unidades organizacionales.')
      ) AS seed(codigo, descripcion)
      CROSS JOIN (
        SELECT id FROM seguridad.usuario WHERE username = 'alvaro.choque' AND deleted_at IS NULL
      ) AS actor
      ON CONFLICT (codigo) DO UPDATE SET
        descripcion = EXCLUDED.descripcion,
        estado = 'ACTIVO',
        deleted_at = NULL,
        updated_at = now(),
        _user_update = EXCLUDED._user_created
    `);

    await queryRunner.query(`
      INSERT INTO seguridad.usuario_rol (
        usuario_id, rol_id, estado, _created_at, _updated_at, _deleted_at, _user_created
      )
      SELECT u.id, r.id, 'ACTIVO', now(), now(), NULL, actor.id
      FROM seguridad.usuario u
      CROSS JOIN seguridad.rol r
      CROSS JOIN (
        SELECT id FROM seguridad.usuario WHERE username = 'alvaro.choque' AND deleted_at IS NULL
      ) AS actor
      WHERE u.username IN ('alvaro.choque', 'missael.apaza', 'ronald.quispe')
        AND u.deleted_at IS NULL
        AND r.codigo = 'ADMINISTRADOR'
        AND r._deleted_at IS NULL
      ON CONFLICT (usuario_id, rol_id) DO UPDATE SET
        estado = 'ACTIVO',
        _deleted_at = NULL,
        _updated_at = now(),
        _user_update = EXCLUDED._user_created
    `);

    await queryRunner.query(`
      INSERT INTO seguridad.rol_modulo_permiso (
        rol_id, modulo_id, permiso_id, estado,
        created_at, updated_at, deleted_at, user_created
      )
      SELECT r.id, m.id, p.id, 'ACTIVO', now(), now(), NULL, actor.id
      FROM seguridad.rol r
      CROSS JOIN seguridad.usuario actor
      JOIN seguridad.modulo m
        ON m.codigo IN (
          'USUARIOS',
          'ROLES',
          'MODULOS',
          'PERMISOS',
          'SESIONES',
          'UNIDADES_ORGANIZACIONALES'
        )
       AND m.deleted_at IS NULL
      JOIN seguridad.permiso p
        ON p.deleted_at IS NULL
       AND (
         (m.codigo = 'USUARIOS' AND left(p.codigo, 8) = 'USUARIO_')
         OR (m.codigo = 'ROLES' AND left(p.codigo, 4) = 'ROL_')
         OR (m.codigo = 'MODULOS' AND left(p.codigo, 7) = 'MODULO_')
         OR (m.codigo = 'PERMISOS' AND left(p.codigo, 8) = 'PERMISO_')
         OR (m.codigo = 'SESIONES' AND left(p.codigo, 7) = 'SESION_')
         OR (  m.codigo = 'UNIDADES_ORGANIZACIONALES'  AND left(p.codigo, 23) = 'UNIDAD_ORGANIZACIONAL_')
       )
      WHERE r.codigo = 'ADMINISTRADOR'
        AND r._deleted_at IS NULL
        AND actor.username = 'alvaro.choque'
        AND actor.deleted_at IS NULL
      ON CONFLICT (rol_id, modulo_id, permiso_id) DO UPDATE SET
        estado = 'ACTIVO',
        deleted_at = NULL,
        updated_at = now(),
        user_update = EXCLUDED.user_created
    `);
  }

  public down(): Promise<void> {
    throw new Error(
      'SeedSecurityData contiene datos de acceso; no se revierte automáticamente para evitar borrar usuarios o permisos en uso.',
    );
  }
}
