import { MigrationInterface, QueryRunner } from 'typeorm';

/** Guarda las coordenadas geográficas de cada inmueble tributario. */
export class GeorreferenciacionInmueble1795500000009
  implements MigrationInterface
{
  name = 'GeorreferenciacionInmueble1795500000009';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.inmueble
        ADD COLUMN IF NOT EXISTS latitud numeric(10, 7),
        ADD COLUMN IF NOT EXISTS longitud numeric(10, 7)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.inmueble
        DROP COLUMN IF EXISTS latitud,
        DROP COLUMN IF EXISTS longitud
    `);
  }
}
