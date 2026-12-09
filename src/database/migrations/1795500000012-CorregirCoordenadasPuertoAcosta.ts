import { MigrationInterface, QueryRunner } from 'typeorm';

/** Corrige el punto geográfico de Puerto Acosta, que estaba varios km al norte. */
export class CorregirCoordenadasPuertoAcosta1795500000012 implements MigrationInterface {
  name = 'CorregirCoordenadasPuertoAcosta1795500000012';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE catalogo.municipio
      SET coordenadas = jsonb_build_object('lat', '-15.5333', 'lng', '-69.2519')
      WHERE codigo_municipio = '020401'
        AND nombre = 'Puerto Acosta'
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE catalogo.municipio
      SET coordenadas = jsonb_build_object('lat', '-15.5000', 'lng', '-69.2500')
      WHERE codigo_municipio = '020401'
        AND nombre = 'Puerto Acosta'
    `);
  }
}
