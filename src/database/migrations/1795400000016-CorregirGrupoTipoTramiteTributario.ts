import { MigrationInterface, QueryRunner } from 'typeorm';

/** Normaliza el grupo del catálogo tramite.tipo_tramite al código oficial. */
export class CorregirGrupoTipoTramiteTributario1795400000016 implements MigrationInterface {
  name = 'CorregirGrupoTipoTramiteTributario1795400000016';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE tramite.tipo_tramite
      SET grupo = 'TRIBUTARIO'
      WHERE upper(trim(grupo)) = 'TRIBUTARIA'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE tramite.tipo_tramite
      SET grupo = 'TRIBUTARIA'
      WHERE upper(trim(grupo)) = 'TRIBUTARIO'
    `);
  }
}
