import { MigrationInterface, QueryRunner } from 'typeorm';

/** Publica las atenciones de Trámites bajo el nombre y la ruta propios de VUT. */
export class RenombrarModuloTramiteVut1795400000004 implements MigrationInterface {
  name = 'RenombrarModuloTramiteVut1795400000004';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE seguridad.modulo
      SET nombre = 'Trámite VUT',
          descripcion = 'Registro y seguimiento de atenciones de la Ventanilla Única de Trámites.',
          ruta = '/tramite-vut',
          estado = 'ACTIVO',
          _deleted_at = NULL,
          _updated_at = now()
      WHERE codigo = 'TRAMITES'
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE seguridad.modulo
      SET nombre = 'Trámites',
          descripcion = 'Atención, seguimiento y pagos de expedientes.',
          ruta = '/tramites',
          _updated_at = now()
      WHERE codigo = 'TRAMITES'
    `);
  }
}
