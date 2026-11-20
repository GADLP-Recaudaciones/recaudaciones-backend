import { MigrationInterface, QueryRunner } from 'typeorm';

/** Legacy Arancel seed: El seed antiguo usaba tablas reemplazadas. Los datos existentes se conservan desde el esquema arancel_prueba renombrado. */
export class SeedArancelData1794578768882 implements MigrationInterface {
  public up(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }

  public down(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }
}
