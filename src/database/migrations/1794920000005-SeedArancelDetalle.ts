import { MigrationInterface, QueryRunner } from 'typeorm';

/** Legacy arancel detail seed: El detalle y sus tarifas usan el modelo nuevo de arancel; no se insertan importes históricos inventados. */
export class SeedArancelDetalle1794920000005 implements MigrationInterface {
  public up(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }

  public down(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }
}
