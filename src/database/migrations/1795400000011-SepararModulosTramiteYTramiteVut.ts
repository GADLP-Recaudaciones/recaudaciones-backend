import { MigrationInterface, QueryRunner } from 'typeorm';

/** Separa la navegación del esquema tramite y del flujo almacenado en tramite_vut. */
export class SepararModulosTramiteYTramiteVut1795400000011 implements MigrationInterface {
  name = 'SepararModulosTramiteYTramiteVut1795400000011';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE seguridad.modulo
      SET nombre = 'Trámites',
          descripcion = 'Tipos y registros principales del esquema tramite.',
          ruta = '/tramites',
          estado = 'ACTIVO',
          _deleted_at = NULL,
          _updated_at = now()
      WHERE codigo = 'TRAMITES'
    `);

    await queryRunner.query(`
      INSERT INTO seguridad.modulo (
        nombre, codigo, descripcion, ruta, estado,
        _created_at, _updated_at, _deleted_at, _user_created
      )
      SELECT 'Trámites VUT', 'TRAMITES_VUT',
        'Atenciones y procesos del esquema tramite_vut.', '/tramite-vut',
        'ACTIVO', now(), now(), NULL, actor.id
      FROM (
        SELECT id FROM seguridad.usuario
        WHERE _deleted_at IS NULL
        ORDER BY _created_at
        LIMIT 1
      ) actor
      ON CONFLICT (codigo) DO UPDATE SET
        nombre = EXCLUDED.nombre,
        descripcion = EXCLUDED.descripcion,
        ruta = EXCLUDED.ruta,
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
      SELECT asignacion.rol_id, modulo_vut.id, asignacion.permiso_id,
        'ACTIVO', now(), now(), NULL, asignacion.user_created
      FROM seguridad.rol_modulo_permiso asignacion
      JOIN seguridad.modulo modulo_tramite ON modulo_tramite.id = asignacion.modulo_id
      JOIN seguridad.modulo modulo_vut ON modulo_vut.codigo = 'TRAMITES_VUT'
      WHERE modulo_tramite.codigo = 'TRAMITES'
        AND asignacion.estado = 'ACTIVO'
        AND asignacion.deleted_at IS NULL
      ON CONFLICT (rol_id, modulo_id, permiso_id) DO UPDATE SET
        estado = 'ACTIVO', deleted_at = NULL, updated_at = now(),
        user_update = EXCLUDED.user_created
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM seguridad.rol_modulo_permiso
      WHERE modulo_id = (SELECT id FROM seguridad.modulo WHERE codigo = 'TRAMITES_VUT')
    `);
    await queryRunner.query(`DELETE FROM seguridad.modulo WHERE codigo = 'TRAMITES_VUT'`);
    await queryRunner.query(`
      UPDATE seguridad.modulo
      SET nombre = 'Trámite VUT',
          descripcion = 'Registro y seguimiento de atenciones de la Ventanilla Única de Trámites.',
          ruta = '/tramite-vut',
          _updated_at = now()
      WHERE codigo = 'TRAMITES'
    `);
  }
}
