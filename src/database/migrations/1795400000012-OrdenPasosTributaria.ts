import { MigrationInterface, QueryRunner } from 'typeorm';

/** Alinea el valor persistido del wizard con su orden funcional actual. */
export class OrdenPasosTributaria1795400000012 implements MigrationInterface {
  name = 'OrdenPasosTributaria1795400000012';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE tributaria.transmision
      SET paso_actual = CASE paso_actual
        WHEN 'BIEN' THEN 'BIEN_SERVICIOS'
        WHEN 'VALORACION' THEN 'LIQUIDACION'
        WHEN 'CONTROL' THEN 'FINALIZACION'
        WHEN 'ENTREGA' THEN 'FINALIZACION'
        ELSE paso_actual
      END
      WHERE paso_actual IN ('BIEN', 'VALORACION', 'CONTROL', 'ENTREGA')
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE tributaria.transmision
      SET paso_actual = CASE paso_actual
        WHEN 'BIEN_SERVICIOS' THEN 'BIEN'
        WHEN 'LIQUIDACION' THEN 'VALORACION'
        WHEN 'FINALIZACION' THEN 'CONTROL'
        ELSE paso_actual
      END
      WHERE paso_actual IN ('BIEN_SERVICIOS', 'LIQUIDACION', 'FINALIZACION')
    `);
  }
}
