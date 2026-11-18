import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedInteresData17949200000014 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO catalogo.interes (
        fecha_publicacion,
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
        seed.fecha_publicacion::date,
        seed.valor::numeric(8,4),
        'ACTIVO',
        now(),
        NULL,
        NULL,
        actor.id,
        NULL,
        NULL
      FROM (
        VALUES
          ('2026-11-01', 2.1500),
          ('2026-11-02', 2.1750),
          ('2026-11-03', 2.2000),
          ('2026-11-04', 2.2250),
          ('2026-11-05', 2.2500),
          ('2026-11-06', 2.2750),
          ('2026-11-07', 2.3000),
          ('2026-11-08', 2.3250),
          ('2026-11-09', 2.3500),
          ('2026-11-10', 2.3750),
          ('2026-11-11', 2.4000),
          ('2026-11-12', 2.4250),
          ('2026-11-13', 2.4500),
          ('2026-11-14', 2.4750),
          ('2026-11-15', 2.5000)
      ) AS seed(fecha_publicacion, valor)
      CROSS JOIN (
        SELECT id
        FROM seguridad.usuario
        WHERE username = 'alvaro.choque'
          AND deleted_at IS NULL
        LIMIT 1
      ) AS actor
      ON CONFLICT (fecha_publicacion) DO UPDATE SET
        valor = EXCLUDED.valor,
        estado = 'ACTIVO',
        _updated_at = now(),
        _deleted_at = NULL,
        _user_update = EXCLUDED._user_created,
        _user_delete = NULL;
    `);
  }

  public down(): Promise<void> {
    throw new Error(
      'Los datos de interés de prueba no se eliminan automáticamente.',
    );
  }
}
