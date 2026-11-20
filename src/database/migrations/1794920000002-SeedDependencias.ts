import { MigrationInterface, QueryRunner } from 'typeorm';

/** Legacy dependencia seed: Las unidades institucionales se cargan en seguridad.unidad_organizacional. */
export class SeedDependencias1794920000002 implements MigrationInterface {
  public up(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }

  public down(queryRunner: QueryRunner): Promise<void> {
    void queryRunner;
    return Promise.resolve();
  }
}
