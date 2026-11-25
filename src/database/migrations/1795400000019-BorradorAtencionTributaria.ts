import { MigrationInterface, QueryRunner } from 'typeorm';

/** Permite iniciar la atención antes de completar el bien y la liquidación. */
export class BorradorAtencionTributaria1795400000019 implements MigrationInterface {
  name = 'BorradorAtencionTributaria1795400000019';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.liquidacion
        ADD COLUMN IF NOT EXISTS subtipo_tramite_id uuid NULL,
        ALTER COLUMN fecha_hecho_generador DROP NOT NULL
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint constraint_row
          JOIN pg_attribute column_row
            ON column_row.attrelid = constraint_row.conrelid
           AND column_row.attnum = ANY (constraint_row.conkey)
          WHERE constraint_row.conrelid = 'tributaria.liquidacion'::regclass
            AND constraint_row.contype = 'f'
            AND column_row.attname = 'subtipo_tramite_id'
        ) THEN
          ALTER TABLE tributaria.liquidacion
            ADD CONSTRAINT fk_liquidacion_subtipo_tramite
            FOREIGN KEY (subtipo_tramite_id)
            REFERENCES tributaria.subtipo(id)
            ON DELETE RESTRICT;
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      ALTER TABLE tributaria.requisito_entregado
        DROP COLUMN IF EXISTS subtipo_tramite_id
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.requisito_entregado
        ADD COLUMN IF NOT EXISTS subtipo_tramite_id uuid NULL
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'fk_requisito_entregado_subtipo_tramite'
        ) THEN
          ALTER TABLE tributaria.requisito_entregado
            ADD CONSTRAINT fk_requisito_entregado_subtipo_tramite
            FOREIGN KEY (subtipo_tramite_id)
            REFERENCES tributaria.subtipo(id)
            ON DELETE RESTRICT;
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      ALTER TABLE tributaria.liquidacion
        DROP CONSTRAINT IF EXISTS fk_liquidacion_subtipo_tramite,
        DROP COLUMN IF EXISTS subtipo_tramite_id
    `);
  }
}
