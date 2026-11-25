import { MigrationInterface, QueryRunner } from 'typeorm';

/** Retira RECIBIDO del flujo de revisión documental VUT. */
export class EstadosRevisionRequisitoVut1795400000008 implements MigrationInterface {
  name = 'EstadosRevisionRequisitoVut1795400000008';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE tramite_vut.requisito_entregado
      SET estado_revision = 'PENDIENTE'
      WHERE estado_revision = 'RECIBIDO'
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    // No se restauran valores históricos RECIBIDO: su significado fue retirado del flujo.
    await queryRunner.query('SELECT 1');
  }
}
