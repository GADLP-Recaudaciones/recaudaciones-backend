import { MigrationInterface, QueryRunner } from 'typeorm';

/** Completa los permisos de edición y estado del catálogo de tipos de trámite. */
export class PermisosCrudTipoTramite1795500000001 implements MigrationInterface {
  name = 'PermisosCrudTipoTramite1795500000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    const actores = (await queryRunner.query(`
      SELECT id FROM seguridad.usuario
      WHERE username = 'alvaro.choque' AND estado = 'ACTIVO' AND _deleted_at IS NULL
    `)) as { id: string }[];
    if (actores.length !== 1) {
      throw new Error(
        'Se requiere exactamente un usuario activo alvaro.choque para registrar los permisos de tipos de trámite.',
      );
    }

    await queryRunner.query(
      `WITH actor AS (
         SELECT $1::uuid AS id
       ), modulo AS (
         SELECT id FROM seguridad.modulo
         WHERE codigo = 'TRAMITES' AND _deleted_at IS NULL
       ), nuevos(codigo, descripcion) AS (
         VALUES
           ('TIPO_TRAMITE_EDITAR', 'Editar tipos de trámite.'),
           ('TIPO_TRAMITE_ESTADO', 'Activar e inactivar tipos de trámite.')
       )
       INSERT INTO seguridad.permiso (
         modulo_id, codigo, descripcion, estado, _created_at, _updated_at,
         _deleted_at, _user_created
       )
       SELECT modulo.id, nuevos.codigo, nuevos.descripcion, 'ACTIVO', now(), now(), NULL, actor.id
       FROM modulo CROSS JOIN nuevos CROSS JOIN actor
       ON CONFLICT (codigo) DO UPDATE SET
         modulo_id = EXCLUDED.modulo_id,
         descripcion = EXCLUDED.descripcion,
         estado = 'ACTIVO',
         _deleted_at = NULL,
         _updated_at = now(),
         _user_update = EXCLUDED._user_created`,
      [actores[0].id],
    );

    await queryRunner.query(
      `INSERT INTO seguridad.rol_modulo_permiso (
         rol_id, modulo_id, permiso_id, estado,
         created_at, updated_at, deleted_at, user_created
       )
       SELECT rol.id, permiso.modulo_id, permiso.id, 'ACTIVO', now(), now(), NULL, $1
       FROM seguridad.rol rol
       INNER JOIN seguridad.permiso permiso
         ON permiso.codigo IN ('TIPO_TRAMITE_EDITAR', 'TIPO_TRAMITE_ESTADO')
        AND permiso._deleted_at IS NULL
       WHERE rol.codigo = 'ADMINISTRADOR' AND rol._deleted_at IS NULL
       ON CONFLICT (rol_id, modulo_id, permiso_id) DO UPDATE SET
         estado = 'ACTIVO', deleted_at = NULL, updated_at = now(),
         user_update = EXCLUDED.user_created, user_deleted = NULL`,
      [actores[0].id],
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM seguridad.rol_modulo_permiso
      WHERE permiso_id IN (
        SELECT id FROM seguridad.permiso
        WHERE codigo IN ('TIPO_TRAMITE_EDITAR', 'TIPO_TRAMITE_ESTADO')
      )
    `);
    await queryRunner.query(`
      DELETE FROM seguridad.permiso
      WHERE codigo IN ('TIPO_TRAMITE_EDITAR', 'TIPO_TRAMITE_ESTADO')
    `);
  }
}
