import { MigrationInterface, QueryRunner } from 'typeorm';

/** Legacy tipo de trámite seed: El catálogo tipo_tramite_catalogo fue reemplazado por tipo_arancel. */
export class SeedTipoTramiteCatalogo1794600000004 implements MigrationInterface {
  public up(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }

  public down(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }
}
