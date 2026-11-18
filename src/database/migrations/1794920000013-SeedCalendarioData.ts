import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedCalendarioData1794920000013 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO catalogo.calendario (
        fecha,
        dia_habil,
        descripcion,
        estado,
        _created_at,
        _updated_at,
        _deleted_at,
        _user_created,
        _user_update,
        _user_delete
      )
      SELECT
        seed.fecha::date,
        seed.dia_habil,
        seed.descripcion,
        'ACTIVO',
        now(),
        now(),
        NULL,
        actor.id,
        NULL,
        NULL
      FROM (
        VALUES
          ('2026-11-18', true, NULL),
          ('2026-11-19', true, NULL),
          ('2026-11-20', true, NULL),
          ('2026-11-21', false, 'Sábado'),
          ('2026-11-22', false, 'Domingo'),
          ('2026-11-23', true, NULL),
          ('2026-11-24', true, NULL),
          ('2026-11-25', true, NULL),
          ('2026-11-26', true, NULL),
          ('2026-11-27', true, NULL),
          ('2026-11-28', false, 'Sábado'),
          ('2026-11-29', false, 'Domingo'),
          ('2026-11-30', true, NULL),
          ('2026-12-01', true, NULL),
          ('2026-12-02', true, NULL)
      ) AS seed(fecha, dia_habil, descripcion)
      CROSS JOIN (
        SELECT id
        FROM seguridad.usuario
        WHERE username = 'alvaro.choque'
          AND deleted_at IS NULL
        LIMIT 1
      ) AS actor
      ON CONFLICT (fecha) DO UPDATE SET
        dia_habil = EXCLUDED.dia_habil,
        descripcion = EXCLUDED.descripcion,
        estado = 'ACTIVO',
        _updated_at = now(),
        _deleted_at = NULL,
        _user_update = EXCLUDED._user_created,
        _user_delete = NULL;
    `);
  }

  public down(): Promise<void> {
    throw new Error('Los datos de calendario no se eliminan automáticamente.');
  }
}
