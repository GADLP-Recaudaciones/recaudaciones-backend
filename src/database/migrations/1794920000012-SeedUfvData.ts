import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedUfvData1794920000012 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO catalogo.ufv (
        fecha,
        valor,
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
        seed.valor::numeric(12,6),
        'ACTIVO',
        now(),
        NULL,
        NULL,
        actor.id,
        NULL,
        NULL
      FROM (
        VALUES
          ('2026-11-01', 3.015432),
          ('2026-11-02', 3.015678),
          ('2026-11-03', 3.015921),
          ('2026-11-04', 3.016154),
          ('2026-11-05', 3.016389),
          ('2026-11-06', 3.016625),
          ('2026-11-07', 3.016870),
          ('2026-11-08', 3.017112),
          ('2026-11-09', 3.017356),
          ('2026-11-10', 3.017601),
          ('2026-11-11', 3.017845),
          ('2026-11-12', 3.018091),
          ('2026-11-13', 3.018337),
          ('2026-11-14', 3.018582),
          ('2026-11-15', 3.018829)
      ) AS seed(fecha, valor)
      CROSS JOIN (
        SELECT id
        FROM seguridad.usuario
        WHERE username = 'alvaro.choque'
          AND deleted_at IS NULL
        LIMIT 1
      ) AS actor
      ON CONFLICT (fecha) DO UPDATE SET
        valor = EXCLUDED.valor,
        estado = 'ACTIVO',
        _updated_at = now(),
        _deleted_at = NULL,
        _user_update = EXCLUDED._user_created,
        _user_delete = NULL;
    `);
  }

  public down(): Promise<void> {
    throw new Error('Los datos UFV de prueba no se eliminan automáticamente.');
  }
}
