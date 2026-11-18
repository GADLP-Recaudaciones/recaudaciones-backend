import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedCatalogosAranceles1794920000002 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      DECLARE
        v_admin uuid;
        v_rol uuid;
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

        SELECT id INTO v_rol
        FROM seguridad.rol
        WHERE codigo = 'ADMINISTRADOR' AND _deleted_at IS NULL;
        IF v_rol IS NULL THEN
          RAISE EXCEPTION 'Ejecuta primero la migración de seguridad: falta el rol ADMINISTRADOR.';
        END IF;

        INSERT INTO seguridad.modulo (
          nombre, codigo, descripcion, ruta, estado, created_at, updated_at,
          deleted_at, _user_created
        )
        VALUES
          (
            'Catálogos',
            'CATALOGOS',
            'Datos maestros de bancos, cuentas, personas y calendario.',
            '/catalogo',
            'ACTIVO',
            now(),
            now(),
            NULL,
            v_admin
          ),
          (
            'Aranceles',
            'ARANCELES',
            'Tipos de trámite, aranceles, tarifas y requisitos.',
            '/arancel',
            'ACTIVO',
            now(),
            now(),
            NULL,
            v_admin
          )
        ON CONFLICT (codigo) DO UPDATE SET
          nombre = EXCLUDED.nombre,
          descripcion = EXCLUDED.descripcion,
          ruta = EXCLUDED.ruta,
          estado = 'ACTIVO',
          deleted_at = NULL,
          updated_at = now(),
          _user_update = v_admin;

        INSERT INTO seguridad.permiso (
          codigo, descripcion, estado, created_at, updated_at, deleted_at,
          _user_created
        )
        VALUES
          ('BANCO_VER', 'Consultar bancos.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('BANCO_GESTIONAR', 'Crear, editar y cambiar estado de bancos.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('CUENTA_BANCARIA_VER', 'Consultar cuentas bancarias.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('CUENTA_BANCARIA_GESTIONAR', 'Crear, editar y cambiar estado de cuentas.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('DEPENDENCIA_VER', 'Consultar dependencias.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('DEPENDENCIA_GESTIONAR', 'Crear, editar y cambiar estado de dependencias.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('INTERES_VER', 'Consultar intereses.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('INTERES_GESTIONAR', 'Crear, editar y cambiar estado de intereses.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('CALENDARIO_VER', 'Consultar el calendario.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('CALENDARIO_GESTIONAR', 'Crear, editar y cambiar estado de fechas.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('PERSONA_NATURAL_VER', 'Consultar personas naturales.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('PERSONA_NATURAL_GESTIONAR', 'Crear, editar y cambiar estado de personas naturales.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('PERSONA_JURIDICA_VER', 'Consultar personas jurídicas.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('PERSONA_JURIDICA_GESTIONAR', 'Crear, editar y cambiar estado de personas jurídicas.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('REQUISITO_VER', 'Consultar requisitos.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('REQUISITO_GESTIONAR', 'Crear, editar y cambiar estado de requisitos.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('UFV_VER', 'Consultar valores UFV.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('UFV_GESTIONAR', 'Crear, editar, sincronizar y cambiar estado de UFV.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('TIPO_TRAMITE_VER', 'Consultar tipos de trámite.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('TIPO_TRAMITE_GESTIONAR', 'Crear, editar y cambiar estado de tipos de trámite.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('ARANCEL_GENERAL_VER', 'Consultar aranceles generales.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('ARANCEL_GENERAL_GESTIONAR', 'Crear, editar y cambiar estado de aranceles.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('ARANCEL_DETALLE_VER', 'Consultar detalles de arancel.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('ARANCEL_DETALLE_GESTIONAR', 'Crear, editar y cambiar estado de detalles.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('TARIFA_VER', 'Consultar tarifas.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('TARIFA_GESTIONAR', 'Crear, editar y cambiar estado de tarifas.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('ARANCEL_RANGO_VER', 'Consultar rangos de tarifa.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('ARANCEL_RANGO_GESTIONAR', 'Crear, editar y cambiar estado de rangos.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('ARANCEL_REQUISITO_VER', 'Consultar requisitos de trámite.', 'ACTIVO', now(), now(), NULL, v_admin),
          ('ARANCEL_REQUISITO_GESTIONAR', 'Crear, editar y cambiar estado de requisitos de trámite.', 'ACTIVO', now(), now(), NULL, v_admin)
        ON CONFLICT (codigo) DO UPDATE SET
          descripcion = EXCLUDED.descripcion,
          estado = 'ACTIVO',
          deleted_at = NULL,
          updated_at = now(),
          _user_update = v_admin;

        INSERT INTO seguridad.rol_modulo_permiso (
          rol_id, modulo_id, permiso_id, estado, created_at, updated_at,
          deleted_at, user_created
        )
        SELECT v_rol, m.id, p.id, 'ACTIVO', now(), now(), NULL, v_admin
        FROM seguridad.modulo m
        JOIN seguridad.permiso p
          ON (
            (m.codigo = 'CATALOGOS' AND (
              left(p.codigo, char_length('BANCO_')) = 'BANCO_'
              OR left(p.codigo, char_length('CUENTA_BANCARIA_')) = 'CUENTA_BANCARIA_'
              OR left(p.codigo, char_length('DEPENDENCIA_')) = 'DEPENDENCIA_'
              OR left(p.codigo, char_length('INTERES_')) = 'INTERES_'
              OR left(p.codigo, char_length('CALENDARIO_')) = 'CALENDARIO_'
              OR left(p.codigo, char_length('PERSONA_NATURAL_')) = 'PERSONA_NATURAL_'
              OR left(p.codigo, char_length('PERSONA_JURIDICA_')) = 'PERSONA_JURIDICA_'
              OR left(p.codigo, char_length('REQUISITO_')) = 'REQUISITO_'
              OR left(p.codigo, char_length('UFV_')) = 'UFV_'
            ))
            OR (m.codigo = 'ARANCELES' AND (
              left(p.codigo, char_length('TIPO_TRAMITE_')) = 'TIPO_TRAMITE_'
              OR left(p.codigo, char_length('ARANCEL_GENERAL_')) = 'ARANCEL_GENERAL_'
              OR left(p.codigo, char_length('ARANCEL_DETALLE_')) = 'ARANCEL_DETALLE_'
              OR left(p.codigo, char_length('TARIFA_')) = 'TARIFA_'
              OR left(p.codigo, char_length('ARANCEL_RANGO_')) = 'ARANCEL_RANGO_'
              OR left(p.codigo, char_length('ARANCEL_REQUISITO_')) = 'ARANCEL_REQUISITO_'
            ))
          )
        WHERE m.codigo IN ('CATALOGOS', 'ARANCELES')
          AND m.deleted_at IS NULL
          AND p.deleted_at IS NULL
        ON CONFLICT (rol_id, modulo_id, permiso_id) DO UPDATE SET
          estado = 'ACTIVO',
          deleted_at = NULL,
          updated_at = now(),
          user_update = v_admin;
      END $$;
    `);
  }

  public down(): Promise<void> {
    throw new Error(
      'SeedCatalogosAranceles contiene permisos que pueden estar en uso; no se revierte automáticamente.',
    );
  }
}
