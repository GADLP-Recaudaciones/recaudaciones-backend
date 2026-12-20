import { MigrationInterface, QueryRunner } from 'typeorm';

/** Restringe el estado funcional de la transmisión a NORMAL o EXENCION. */
export class EstadoTransmisionNormalExencion1795500000014
  implements MigrationInterface
{
  name = 'EstadoTransmisionNormalExencion1795500000014';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE tributaria.transmision t
      SET estado_transmision = CASE WHEN EXISTS (
        SELECT 1
        FROM tributaria.calculo_tributario c
        WHERE c.liquidacion_id = t.id
          AND c.estado = 'ACTIVO'
          AND c._deleted_at IS NULL
          AND c.parametros_aplicados->>'es_exencion' = 'true'
          AND c.exencion = 100
          AND c.total_pagar = 0
      ) THEN 'EXENCION' ELSE 'NORMAL' END
    `);
    await queryRunner.query(`
      ALTER TABLE tributaria.transmision
      ALTER COLUMN estado_transmision SET DEFAULT 'NORMAL'
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'chk_transmision_estado_transmision'
            AND conrelid = 'tributaria.transmision'::regclass
        ) THEN
          ALTER TABLE tributaria.transmision
          ADD CONSTRAINT chk_transmision_estado_transmision
          CHECK (estado_transmision IN ('NORMAL', 'EXENCION'));
        END IF;
      END $$;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.transmision
      DROP CONSTRAINT IF EXISTS chk_transmision_estado_transmision,
      ALTER COLUMN estado_transmision DROP DEFAULT
    `);
  }
}
