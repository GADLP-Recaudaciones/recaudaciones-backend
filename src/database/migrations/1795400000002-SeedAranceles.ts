import { MigrationInterface, QueryRunner } from 'typeorm';

/** Verifica el esquema normalizado de Arancel sin inventar tarifas oficiales. */
export class SeedAranceles1795400000002 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const resultado: unknown = await queryRunner.query(`
      SELECT tabla.nombre
      FROM unnest(ARRAY[
        'tipo_arancel',
        'unidad_ejecutora',
        'arancel_general',
        'arancel_detalle',
        'arancel_tarifa',
        'arancel_requisito'
      ]) AS tabla(nombre)
      WHERE to_regclass(format('arancel.%I', tabla.nombre)) IS NULL
      ORDER BY tabla.nombre
    `);

    if (!Array.isArray(resultado)) {
      throw new Error('No se pudo validar el esquema arancel.');
    }

    const tablasFaltantes = (resultado as { nombre: string }[]).map(
      (tabla) => tabla.nombre,
    );

    if (tablasFaltantes.length > 0) {
      throw new Error(
        `Faltan tablas del modelo nuevo de arancel: ${tablasFaltantes.join(', ')}. Ejecuta primero la sincronización del esquema.`,
      );
    }

    // Las tablas y registros existentes se preservan al renombrar
    // arancel_prueba. No se insertan importes de prueba en la base institucional.
  }

  public down(queryRunner: QueryRunner): Promise<void> {
    // Este seed solo valida la estructura y no modifica registros.
    void queryRunner;
    return Promise.resolve();
  }
}
