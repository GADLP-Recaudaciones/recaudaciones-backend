import { MigrationInterface, QueryRunner } from 'typeorm';

/** Sustituye el esquema legado por el modelo nuevo y conserva las tablas actuales. */
export class ReplaceArancelSchema1795372800000 implements MigrationInterface {
  name = 'ReplaceArancelSchema1795372800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.schemata
          WHERE schema_name = 'arancel_prueba'
        ) THEN
          DROP SCHEMA IF EXISTS arancel CASCADE;
          ALTER SCHEMA arancel_prueba RENAME TO arancel;
        ELSIF EXISTS (
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'arancel' AND table_name = 'tipo_arancel'
        ) THEN
          -- Nest synchronize ya creó el modelo nuevo directamente en arancel.
          -- Solo se retiran tablas legadas cuyos nombres no colisionan.
          DROP TABLE IF EXISTS arancel.tipo_tramite_catalogo CASCADE;
          DROP TABLE IF EXISTS arancel.tarifa CASCADE;
          DROP TABLE IF EXISTS arancel.requisito CASCADE;
          DROP TABLE IF EXISTS arancel.arancel_rango CASCADE;
        ELSE
          DROP SCHEMA IF EXISTS arancel CASCADE;
          CREATE SCHEMA arancel;
        END IF;
      END $$;
    `);
  }

  public down(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.reject(
      new Error(
        'Migración irreversible: el esquema arancel anterior fue eliminado y sus datos no se conservaron.',
      ),
    );
  }
}
