import { MigrationInterface, QueryRunner } from 'typeorm';

export class RepairSecurityUsers1794578768881 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
      INSERT INTO seguridad.usuario (
        username, email, ci, estado, created_at, updated_at, deleted_at,
        _user_created
      )
      VALUES
        (
          'alvaro.choque',
          'alvaro.choque@lapaz.gob.bo',
          '123456',
          'ACTIVO',
          now(),
          now(),
          NULL,
          NULL
        ),
        (
          'missael.apaza',
          'missael.apaza@lapaz.gob.bo',
          '1234567',
          'ACTIVO',
          now(),
          now(),
          NULL,
          NULL
        ),
        (
          'ronald.quispe',
          'ronald.quispe@lapaz.gob.bo',
          '12345678',
          'ACTIVO',
          now(),
          now(),
          NULL,
          NULL
        )
      ON CONFLICT (username) DO NOTHING;

      IF NOT EXISTS (
        SELECT 1
        FROM seguridad.usuario
        WHERE estado = 'ACTIVO' AND deleted_at IS NULL
      ) THEN
        RAISE EXCEPTION
          'No hay usuarios activos en seguridad.usuario después de reparar el seed.';
      END IF;
      END $$;
    `);
  }

  public down(): Promise<void> {
    throw new Error(
      'RepairSecurityUsers crea usuarios que pueden estar en uso; no se eliminan automáticamente.',
    );
  }
}
