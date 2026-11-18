import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedCatalogoDemoData1794844525876 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      DECLARE
        v_admin uuid;
      BEGIN
        SELECT id INTO v_admin
        FROM seguridad.usuario
        WHERE estado = 'ACTIVO' AND deleted_at IS NULL
        ORDER BY
          CASE WHEN username = 'alvaro.choque' THEN 0 ELSE 1 END,
          created_at,
          id
        LIMIT 1;
        IF v_admin IS NULL THEN
          RAISE EXCEPTION 'No hay usuarios activos en seguridad.usuario.';
        END IF;

        INSERT INTO catalogo.banco (nombre, codigo_bc, _user_created)
        VALUES ('BANCO DEMO NO OFICIAL', 'DEMO', v_admin)
        ON CONFLICT (nombre) DO NOTHING;

        INSERT INTO catalogo.dependencia (
          codigo, nombre, abreviacion, es_unidad_desconcentrada, _user_created
        )
        VALUES (
          'DEPENDENCIA_DEMO',
          'Dependencia de demostración (no oficial)',
          'DEMO',
          false,
          v_admin
        )
        ON CONFLICT (codigo) DO NOTHING;

        INSERT INTO catalogo.requisito (codigo, descripcion, _user_created)
        VALUES (
          'DEMO-SEED-001',
          'Documento ficticio de demostración; no usar en trámites reales.',
          v_admin
        )
        ON CONFLICT (codigo) DO NOTHING;

        INSERT INTO arancel.tipo_tramite_catalogo (
          codigo, nombre, descripcion, tipo_vut, dependencia_ejecutora_id,
          requiere_hoja_ruta, requiere_derivacion, _user_created
        )
        SELECT
          'DEMO_SEED_001',
          'Trámite de demostración (no oficial)',
          'Registro ficticio creado únicamente para datos de demostración.',
          'PRESENCIAL',
          d.id,
          false,
          false,
          v_admin
        FROM catalogo.dependencia d
        WHERE d.codigo = 'DEPENDENCIA_DEMO'
        ON CONFLICT (codigo) DO NOTHING;

        INSERT INTO catalogo.cuenta_bancaria (
          banco_id, dependencia_id, nro_cuenta, nombre_cuenta, tipo, _user_created
        )
        SELECT
          b.id,
          d.id,
          'DEMO-000000000001',
          'Cuenta de demostración (no oficial)',
          'CORRIENTE',
          v_admin
        FROM catalogo.banco b
        CROSS JOIN catalogo.dependencia d
        WHERE b.nombre = 'BANCO DEMO NO OFICIAL'
          AND d.codigo = 'DEPENDENCIA_DEMO'
        ON CONFLICT (banco_id, nro_cuenta) DO NOTHING;

        INSERT INTO catalogo.persona_natural (
          tipo_documento, numero_documento, complemento, expedido, nombres,
          apellido_paterno, apellido_materno, domicilio, telefono, email,
          fecha_nacimiento, estado_civil, _user_created
        )
        VALUES (
          'DEMO',
          '0000000000',
          '',
          '',
          'PERSONA DE DEMOSTRACION',
          'NO REAL',
          NULL,
          NULL,
          NULL,
          NULL,
          NULL,
          'NO DECLARADO',
          v_admin
        )
        ON CONFLICT (
          tipo_documento, numero_documento, complemento, expedido
        ) DO NOTHING;

        INSERT INTO catalogo.persona_juridica (
          nit, razon_social, domicilio, telefono, email, _user_created
        )
        VALUES (
          'DEMO-000000000',
          'ENTIDAD DE DEMOSTRACION NO OFICIAL',
          NULL,
          NULL,
          NULL,
          v_admin
        )
        ON CONFLICT (nit) DO NOTHING;

        INSERT INTO catalogo.ufv (fecha, valor, _user_created)
        VALUES (DATE '1900-01-01', 1.000000, v_admin)
        ON CONFLICT (fecha) DO NOTHING;

        INSERT INTO catalogo.interes (fecha_publicacion, valor, _user_created)
        VALUES (DATE '1900-01-01', 0.0100, v_admin)
        ON CONFLICT (fecha_publicacion) DO NOTHING;

        INSERT INTO catalogo.calendario (
          fecha, dia_habil, descripcion, _user_created
        )
        VALUES (
          DATE '1900-01-01',
          false,
          'DEMO - FECHA FICTICIA, NO OFICIAL',
          v_admin
        )
        ON CONFLICT (fecha) DO NOTHING;

        INSERT INTO arancel.requisito (
          tipo_tramite_id, requisito_catalogo_id, obligatorio, orden, _user_created
        )
        SELECT t.id, r.id, true, 1, v_admin
        FROM arancel.tipo_tramite_catalogo t
        CROSS JOIN catalogo.requisito r
        WHERE t.codigo = 'DEMO_SEED_001'
          AND r.codigo = 'DEMO-SEED-001'
        ON CONFLICT (tipo_tramite_id, requisito_catalogo_id) DO NOTHING;
      END $$;
    `);
  }

  public down(): Promise<void> {
    throw new Error(
      'SeedCatalogoDemoData contiene registros que pueden estar en uso; no se revierte automáticamente.',
    );
  }
}
