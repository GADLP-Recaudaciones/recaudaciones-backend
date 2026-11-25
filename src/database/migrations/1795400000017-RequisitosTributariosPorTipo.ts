import { MigrationInterface, QueryRunner } from 'typeorm';

/** Alinea requisitos_tributarios con el modelo oficial por tipo de trámite. */
export class RequisitosTributariosPorTipo1795400000017 implements MigrationInterface {
  name = 'RequisitosTributariosPorTipo1795400000017';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.requisitos_tributarios
        ADD COLUMN IF NOT EXISTS tipo_tramite_id uuid NULL
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'tributaria'
            AND table_name = 'requisitos_tributarios'
            AND column_name = 'subtipo_tramite_id'
        ) THEN
          UPDATE tributaria.requisitos_tributarios requisito
          SET tipo_tramite_id = subtipo.tipo_tramite_id
          FROM tributaria.subtipo subtipo
          WHERE requisito.subtipo_tramite_id = subtipo.id
            AND requisito.tipo_tramite_id IS NULL;
        END IF;

        IF EXISTS (
          SELECT 1 FROM tributaria.requisitos_tributarios
          WHERE tipo_tramite_id IS NULL
        ) THEN
          RAISE EXCEPTION 'Hay requisitos tributarios sin tipo_tramite_id. Corrija esos registros antes de migrar.';
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      ALTER TABLE tributaria.requisitos_tributarios
        ALTER COLUMN tipo_tramite_id SET NOT NULL,
        DROP COLUMN IF EXISTS subtipo_tramite_id,
        DROP COLUMN IF EXISTS obligatorio
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint constraint_row
          JOIN pg_attribute column_row
            ON column_row.attrelid = constraint_row.conrelid
           AND column_row.attnum = ANY (constraint_row.conkey)
          WHERE constraint_row.conrelid = 'tributaria.requisitos_tributarios'::regclass
            AND constraint_row.contype = 'f'
            AND column_row.attname = 'tipo_tramite_id'
        ) THEN
          ALTER TABLE tributaria.requisitos_tributarios
            ADD CONSTRAINT fk_requisitos_tributarios_tipo_tramite_v2
            FOREIGN KEY (tipo_tramite_id)
            REFERENCES tramite.tipo_tramite(id)
            ON DELETE RESTRICT;
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'UQ_requisito_tributario_tipo_requisito'
        ) THEN
          ALTER TABLE tributaria.requisitos_tributarios
            ADD CONSTRAINT "UQ_requisito_tributario_tipo_requisito"
            UNIQUE (tipo_tramite_id, requisito_id);
        END IF;
      END $$;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.requisitos_tributarios
        DROP CONSTRAINT IF EXISTS "UQ_requisito_tributario_tipo_requisito",
        DROP CONSTRAINT IF EXISTS fk_requisitos_tributarios_tipo_tramite_v2,
        ADD COLUMN IF NOT EXISTS subtipo_tramite_id uuid NULL,
        ADD COLUMN IF NOT EXISTS obligatorio boolean NOT NULL DEFAULT true
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'fk_requisitos_tributarios_subtipo'
        ) THEN
          ALTER TABLE tributaria.requisitos_tributarios
            ADD CONSTRAINT fk_requisitos_tributarios_subtipo
            FOREIGN KEY (subtipo_tramite_id)
            REFERENCES tributaria.subtipo(id)
            ON DELETE RESTRICT;
        END IF;
      END $$;
    `);
  }
}
