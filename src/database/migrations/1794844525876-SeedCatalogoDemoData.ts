import { MigrationInterface, QueryRunner } from 'typeorm';

/** Legacy demo catalog seed: Este seed dependía de catalogo.dependencia y de tablas del esquema arancel anterior. */
export class SeedCatalogoDemoData1794844525876 implements MigrationInterface {
  public up(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }

  public down(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }
}
