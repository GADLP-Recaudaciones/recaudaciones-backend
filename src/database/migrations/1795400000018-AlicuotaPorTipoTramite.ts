import { MigrationInterface, QueryRunner } from 'typeorm';

/** Alinea tributaria.alicuota con el modelo oficial relacionado por tipo. */
export class AlicuotaPorTipoTramite1795400000018 implements MigrationInterface {
  name = 'AlicuotaPorTipoTramite1795400000018';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.alicuota
        ADD COLUMN IF NOT EXISTS tipo_tramite_id uuid NULL
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'tributaria'
            AND table_name = 'alicuota'
            AND column_name = 'subtipo_tramite_id'
        ) THEN
          UPDATE tributaria.alicuota alicuota
          SET tipo_tramite_id = subtipo.tipo_tramite_id
          FROM tributaria.subtipo subtipo
          WHERE alicuota.subtipo_tramite_id = subtipo.id
            AND alicuota.tipo_tramite_id IS NULL;
        END IF;

        IF EXISTS (
          SELECT 1 FROM tributaria.alicuota
          WHERE tipo_tramite_id IS NULL
        ) THEN
          RAISE EXCEPTION 'Hay alícuotas sin tipo_tramite_id. Corrija esos registros antes de migrar.';
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      ALTER TABLE tributaria.alicuota
        ALTER COLUMN tipo_tramite_id SET NOT NULL,
        DROP COLUMN IF EXISTS subtipo_tramite_id
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint constraint_row
          JOIN pg_attribute column_row
            ON column_row.attrelid = constraint_row.conrelid
           AND column_row.attnum = ANY (constraint_row.conkey)
          WHERE constraint_row.conrelid = 'tributaria.alicuota'::regclass
            AND constraint_row.contype = 'f'
            AND column_row.attname = 'tipo_tramite_id'
        ) THEN
          ALTER TABLE tributaria.alicuota
            ADD CONSTRAINT fk_tributaria_alicuota_tipo_tramite_v2
            FOREIGN KEY (tipo_tramite_id)
            REFERENCES tramite.tipo_tramite(id)
            ON DELETE RESTRICT;
        END IF;
      END $$;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.alicuota
        ADD COLUMN IF NOT EXISTS subtipo_tramite_id uuid NULL,
        ALTER COLUMN tipo_tramite_id DROP NOT NULL,
        DROP CONSTRAINT IF EXISTS fk_tributaria_alicuota_tipo_tramite_v2
    `);
  }
}
