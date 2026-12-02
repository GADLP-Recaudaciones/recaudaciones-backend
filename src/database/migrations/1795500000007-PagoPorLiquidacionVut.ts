import { MigrationInterface, QueryRunner } from 'typeorm';

/** Deprecated: los pagos VUT se relacionan únicamente con tramite.tramite. */
export class PagoPorLiquidacionVut1795500000007 implements MigrationInterface {
  name = 'PagoPorLiquidacionVut1795500000007';

  async up(_queryRunner: QueryRunner): Promise<void> {
    // Se conserva el nombre de migración para instalaciones que ya la registraron.
  }

  async down(_queryRunner: QueryRunner): Promise<void> {
    // No se restaura una columna que ya no forma parte del modelo de pagos.
  }
}
