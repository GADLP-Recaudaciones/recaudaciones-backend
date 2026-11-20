import { MigrationInterface, QueryRunner } from 'typeorm';

/** Legacy arancel general seed: El modelo arancel general actual no contiene dependencia ni cuenta destino. */
export class SeedArancelGeneral1794920000004 implements MigrationInterface {
  public up(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }

  public down(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }
}
