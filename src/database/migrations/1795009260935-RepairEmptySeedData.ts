import { MigrationInterface, QueryRunner } from 'typeorm';

import { SeedSecurityData1794578768881 } from './1794578768881-SeedSecurityData';
import { RepairSecurityUsers1794578768881 } from './1794578768881-RepairSecurityUsers';
import { SeedArancelData1794578768882 } from './1794578768882-SeedArancelData';
import { SeedTipoTramiteCatalogo1794600000004 } from './1794600000004-SeedTipoTramiteCatalogo';
import { SeedCatalogosAranceles1794842736408 } from './1794842736408-SeedCatalogosAranceles';
import { SeedCatalogoDemoData1794844525876 } from './1794844525876-SeedCatalogoDemoData';
import { SeedTributariaBienesData1794846000000 } from './1794846000000-SeedTributariaBienesData';
import { SeedUnidadesOrganizacionales1794920000000 } from './1794920000000-SeedUnidadesOrganizacionales';
import { SeedBancos1794920000001 } from './1794920000001-SeedBancos';
import { SeedDependencias1794920000002 } from './1794920000002-SeedDependencias';
import { SeedCuentasBancarias1794920000003 } from './1794920000003-SeedCuentasBancarias';
import { SeedArancelGeneral1794920000004 } from './1794920000004-SeedArancelGeneral';
import { SeedArancelDetalle1794920000005 } from './1794920000005-SeedArancelDetalle';

export class RepairEmptySeedData1795009260935 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM seguridad.usuario)
          OR EXISTS (SELECT 1 FROM seguridad.rol)
          OR EXISTS (SELECT 1 FROM seguridad.modulo)
          OR EXISTS (SELECT 1 FROM seguridad.permiso)
          OR EXISTS (SELECT 1 FROM seguridad.usuario_rol)
          OR EXISTS (SELECT 1 FROM seguridad.rol_modulo_permiso)
          OR EXISTS (SELECT 1 FROM seguridad.unidad_organizacional)
          OR EXISTS (SELECT 1 FROM catalogo.banco)
          OR EXISTS (SELECT 1 FROM catalogo.dependencia)
          OR EXISTS (SELECT 1 FROM catalogo.cuenta_bancaria)
          OR EXISTS (SELECT 1 FROM catalogo.requisito)
          OR EXISTS (SELECT 1 FROM catalogo.ufv)
          OR EXISTS (SELECT 1 FROM catalogo.interes)
          OR EXISTS (SELECT 1 FROM catalogo.calendario)
          OR EXISTS (SELECT 1 FROM catalogo.persona_natural)
          OR EXISTS (SELECT 1 FROM catalogo.persona_juridica)
          OR EXISTS (SELECT 1 FROM arancel.tipo_tramite_catalogo)
          OR EXISTS (SELECT 1 FROM arancel.requisito)
          OR EXISTS (SELECT 1 FROM arancel.arancel_general)
          OR EXISTS (SELECT 1 FROM arancel.arancel_detalle)
          OR EXISTS (SELECT 1 FROM arancel.tarifa)
          OR EXISTS (SELECT 1 FROM arancel.arancel_rango)
          OR EXISTS (SELECT 1 FROM tributaria.tipo_tramite_tributario)
          OR EXISTS (SELECT 1 FROM tributaria.subtipo_tramite)
          OR EXISTS (SELECT 1 FROM tributaria.inmueble)
          OR EXISTS (SELECT 1 FROM tributaria.mueble)
        THEN
          RAISE EXCEPTION
            'No se puede reparar automáticamente: una o más tablas de seed ya contienen datos.';
        END IF;
      END $$;
    `);

    const seeds: MigrationInterface[] = [
      new SeedSecurityData1794578768881(),
      new RepairSecurityUsers1794578768881(),
      new SeedArancelData1794578768882(),
      new SeedTipoTramiteCatalogo1794600000004(),
      new SeedCatalogosAranceles1794842736408(),
      new SeedCatalogoDemoData1794844525876(),
      new SeedTributariaBienesData1794846000000(),
      new SeedUnidadesOrganizacionales1794920000000(),
      new SeedBancos1794920000001(),
      new SeedDependencias1794920000002(),
      new SeedCuentasBancarias1794920000003(),
      new SeedArancelGeneral1794920000004(),
      new SeedArancelDetalle1794920000005(),
    ];

    for (const seed of seeds) {
      await seed.up(queryRunner);
    }
  }

  public down(): Promise<void> {
    throw new Error(
      'RepairEmptySeedData no se revierte automáticamente para evitar borrar datos cargados posteriormente.',
    );
  }
}
