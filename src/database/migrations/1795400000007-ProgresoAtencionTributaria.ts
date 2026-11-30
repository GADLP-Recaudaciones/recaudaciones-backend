import { MigrationInterface, QueryRunner } from 'typeorm';

/** Persiste el último paso alcanzado por cada atención del wizard tributario. */
export class ProgresoAtencionTributaria1795400000007 implements MigrationInterface {
  name = 'ProgresoAtencionTributaria1795400000007';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        -- En el modelo vigente la transmisión se guarda en liquidacion.
        -- Conserva el nombre anterior solo para bases que aún no ejecutaron
        -- la migración de renombre ModeloTributariaAdjunto.
        IF to_regclass('tributaria.liquidacion') IS NOT NULL THEN
          ALTER TABLE tributaria.liquidacion
            ADD COLUMN IF NOT EXISTS paso_actual varchar(30) NOT NULL DEFAULT 'SOLICITUD';
        ELSIF to_regclass('tributaria.transmision') IS NOT NULL THEN
          ALTER TABLE tributaria.transmision
            ADD COLUMN IF NOT EXISTS paso_actual varchar(30) NOT NULL DEFAULT 'SOLICITUD';
        END IF;
      END $$;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF to_regclass('tributaria.liquidacion') IS NOT NULL THEN
          ALTER TABLE tributaria.liquidacion DROP COLUMN IF EXISTS paso_actual;
        ELSIF to_regclass('tributaria.transmision') IS NOT NULL THEN
          ALTER TABLE tributaria.transmision DROP COLUMN IF EXISTS paso_actual;
        END IF;
      END $$;
    `);
  }
}
