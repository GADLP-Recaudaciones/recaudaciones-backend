import { MigrationInterface, QueryRunner } from 'typeorm';

export class GrupoTipoTramite1795400000010 implements MigrationInterface {
  name = 'GrupoTipoTramite1795400000010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tramite.tipo_tramite
      ADD COLUMN grupo varchar(30) NOT NULL DEFAULT 'VUT'
    `);
    await queryRunner.query(`
      UPDATE tramite.tipo_tramite
      SET grupo = 'TRIBUTARIO'
      WHERE upper(nombre) = 'TRIBUTARIA'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE tramite.tipo_tramite DROP COLUMN grupo`,
    );
  }
}
