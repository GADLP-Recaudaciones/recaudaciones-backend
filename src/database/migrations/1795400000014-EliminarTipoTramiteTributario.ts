import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Elimina el catálogo tributario paralelo. Los subtipos se relacionan con el
 * catálogo oficial tramite.tipo_tramite.
 */
export class EliminarTipoTramiteTributario1795400000014 implements MigrationInterface {
  name = 'EliminarTipoTramiteTributario1795400000014';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF to_regclass('tributaria.subtipo') IS NULL THEN
          RETURN;
        END IF;

        IF EXISTS (
          SELECT 1 FROM tributaria.subtipo WHERE tipo_tramite_id IS NULL
        ) THEN
          RAISE EXCEPTION 'No se puede eliminar tributaria.tipo_tramite_tributario: existen subtipos sin correspondencia en tramite.tipo_tramite. Asigne tipo_tramite_id antes de ejecutar esta migración.';
        END IF;

        IF to_regclass('tramite.tipo_tramite') IS NULL THEN
          RAISE EXCEPTION 'No se puede eliminar tributaria.tipo_tramite_tributario: no existe tramite.tipo_tramite.';
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE IF EXISTS tributaria.subtipo
        DROP COLUMN IF EXISTS tipo_tramite_tributario_id,
        DROP COLUMN IF EXISTS codigo,
        ALTER COLUMN tipo_tramite_id SET NOT NULL;

      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'fk_tributaria_subtipo_tipo_tramite'
        ) THEN
          ALTER TABLE tributaria.subtipo
            VALIDATE CONSTRAINT fk_tributaria_subtipo_tipo_tramite;
        ELSIF to_regclass('tributaria.subtipo') IS NOT NULL THEN
          ALTER TABLE tributaria.subtipo
            ADD CONSTRAINT fk_tributaria_subtipo_tipo_tramite
            FOREIGN KEY (tipo_tramite_id)
            REFERENCES tramite.tipo_tramite(id)
            ON DELETE RESTRICT;
        END IF;
      END $$;

      DROP TABLE IF EXISTS tributaria.tipo_tramite_tributario;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    // Restauración de compatibilidad para rollback. El catálogo restaurado se
    // reconstruye a partir de los tipos oficiales referenciados por subtipos.
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tributaria.tipo_tramite_tributario (
        id uuid PRIMARY KEY,
        codigo varchar(50) NOT NULL UNIQUE,
        nombre varchar(150) NOT NULL,
        descripcion text NULL,
        estado varchar(20) NOT NULL DEFAULT 'ACTIVO',
        _created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        _updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        _deleted_at timestamptz NULL,
        _user_created uuid NULL,
        _user_update uuid NULL,
        _user_delete uuid NULL
      );

      INSERT INTO tributaria.tipo_tramite_tributario (id, codigo, nombre, estado)
      SELECT DISTINCT ON (tt.id)
        tt.id,
        left('TIPO-' || replace(tt.id::text, '-', ''), 50),
        tt.nombre,
        tt.estado
      FROM tramite.tipo_tramite tt
      JOIN tributaria.subtipo s ON s.tipo_tramite_id = tt.id
      ON CONFLICT (id) DO NOTHING;

      ALTER TABLE IF EXISTS tributaria.subtipo
        ADD COLUMN IF NOT EXISTS tipo_tramite_tributario_id uuid NULL,
        ADD COLUMN IF NOT EXISTS codigo varchar(50) NULL;

      UPDATE tributaria.subtipo
      SET tipo_tramite_tributario_id = tipo_tramite_id,
          codigo = left('SUB-' || replace(id::text, '-', ''), 50)
      WHERE tipo_tramite_tributario_id IS NULL OR codigo IS NULL;

      ALTER TABLE IF EXISTS tributaria.subtipo
        ALTER COLUMN tipo_tramite_id DROP NOT NULL,
        ALTER COLUMN codigo SET NOT NULL;
    `);
  }
}
