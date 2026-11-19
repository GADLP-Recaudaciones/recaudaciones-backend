import { MigrationInterface, QueryRunner } from 'typeorm';

/** Sustituye la dependencia del catálogo bancario por una unidad organizacional. */
export class ReplaceCuentaBancariaDependencia1795200000000 implements MigrationInterface {
  name = 'ReplaceCuentaBancariaDependencia1795200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE catalogo.cuenta_bancaria
      ADD COLUMN IF NOT EXISTS unidad_organizacional_id uuid NULL
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint constraint_row
          JOIN pg_attribute column_row
            ON column_row.attrelid = constraint_row.conrelid
           AND column_row.attnum = ANY(constraint_row.conkey)
          WHERE constraint_row.contype = 'f'
            AND constraint_row.conrelid = 'catalogo.cuenta_bancaria'::regclass
            AND constraint_row.confrelid = 'seguridad.unidad_organizacional'::regclass
            AND constraint_row.conkey = ARRAY[column_row.attnum]::smallint[]
            AND column_row.attname = 'unidad_organizacional_id'
        ) THEN
          ALTER TABLE catalogo.cuenta_bancaria
          ADD CONSTRAINT fk_cuenta_bancaria_unidad_organizacional
          FOREIGN KEY (unidad_organizacional_id)
          REFERENCES seguridad.unidad_organizacional(id)
          ON DELETE RESTRICT;
        END IF;
      END $$;
    `);
    // Las dependencias de catálogo no tienen una equivalencia directa y segura
    // con unidades organizacionales; la nueva asociación comienza sin asignar.
    await queryRunner.query(`
      ALTER TABLE catalogo.cuenta_bancaria
      DROP COLUMN IF EXISTS dependencia_id
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE catalogo.cuenta_bancaria
      ADD COLUMN IF NOT EXISTS dependencia_id uuid NULL
    `);
    await queryRunner.query(`
      DO $$
      DECLARE
        fk record;
      BEGIN
        FOR fk IN
          SELECT constraint_row.conname
          FROM pg_constraint constraint_row
          JOIN pg_attribute column_row
            ON column_row.attrelid = constraint_row.conrelid
           AND column_row.attnum = ANY(constraint_row.conkey)
          WHERE constraint_row.contype = 'f'
            AND constraint_row.conrelid = 'catalogo.cuenta_bancaria'::regclass
            AND constraint_row.confrelid = 'seguridad.unidad_organizacional'::regclass
            AND column_row.attname = 'unidad_organizacional_id'
        LOOP
          EXECUTE format(
            'ALTER TABLE catalogo.cuenta_bancaria DROP CONSTRAINT %I',
            fk.conname
          );
        END LOOP;
      END $$;
    `);
    await queryRunner.query(`
      ALTER TABLE catalogo.cuenta_bancaria
      DROP COLUMN IF EXISTS unidad_organizacional_id
    `);
  }
}
