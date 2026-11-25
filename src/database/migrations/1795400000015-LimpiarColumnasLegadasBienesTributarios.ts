import { MigrationInterface, QueryRunner } from 'typeorm';

/** Limpia columnas heredadas que no forman parte de inmueble/mueble oficiales. */
export class LimpiarColumnasLegadasBienesTributarios1795400000015 implements MigrationInterface {
  name = 'LimpiarColumnasLegadasBienesTributarios1795400000015';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE IF EXISTS tributaria.inmueble
        DROP COLUMN IF EXISTS subtipo_tramite_id,
        DROP COLUMN IF EXISTS urbano_rural,
        DROP COLUMN IF EXISTS tipo_vivienda;

      ALTER TABLE IF EXISTS tributaria.mueble
        DROP COLUMN IF EXISTS ruta,
        DROP COLUMN IF EXISTS codigo_catastral;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    // Las columnas eliminadas son ajenas al modelo oficial y su contenido no
    // tiene una equivalencia segura. El rollback solo las vuelve a crear vacías.
    await queryRunner.query(`
      ALTER TABLE IF EXISTS tributaria.inmueble
        ADD COLUMN IF NOT EXISTS subtipo_tramite_id uuid NULL,
        ADD COLUMN IF NOT EXISTS urbano_rural varchar(10) NULL,
        ADD COLUMN IF NOT EXISTS tipo_vivienda varchar(50) NULL;

      ALTER TABLE IF EXISTS tributaria.mueble
        ADD COLUMN IF NOT EXISTS ruta text NULL,
        ADD COLUMN IF NOT EXISTS codigo_catastral varchar(50) NULL;
    `);
  }
}
