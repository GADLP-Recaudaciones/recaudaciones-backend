import { MigrationInterface, QueryRunner } from 'typeorm';

/** Renombra el estado de pago confirmado a pagado en los registros existentes. */
export class RenombrarEstadoPagoPagado1795400000009 implements MigrationInterface {
  name = 'RenombrarEstadoPagoPagado1795400000009';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE pago.pago
      SET estado = 'PAGADO'
      WHERE estado = 'CONFIRMADO'
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE pago.pago
      SET estado = 'CONFIRMADO'
      WHERE estado = 'PAGADO'
    `);
  }
}
