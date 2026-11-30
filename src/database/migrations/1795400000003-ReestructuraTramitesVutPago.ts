import { MigrationInterface, QueryRunner } from 'typeorm';

/** Reemplaza las tablas heredadas por el diseño aprobado en ESTRUCTURA_TRAMITES_VUT.xlsx. */
export class ReestructuraTramitesVutPago1795400000003 implements MigrationInterface {
  name = 'ReestructuraTramitesVutPago1795400000003';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS tramite`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS tramite_vut`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS pago`);

    // Registra el acceso al módulo para instalaciones donde SeedSeguridad ya corrió.
    await queryRunner.query(`
      INSERT INTO seguridad.modulo (
        nombre, codigo, descripcion, ruta, estado, _created_at, _updated_at,
        _deleted_at, _user_created
      )
      SELECT 'Trámites', 'TRAMITES', 'Atención, seguimiento y pagos de expedientes.', '/tramites', 'ACTIVO', now(), now(), NULL, actor.id
      FROM (SELECT id FROM seguridad.usuario WHERE username = 'alvaro.choque' AND _deleted_at IS NULL LIMIT 1) actor
      ON CONFLICT (codigo) DO UPDATE SET nombre = EXCLUDED.nombre,
        descripcion = EXCLUDED.descripcion, ruta = EXCLUDED.ruta, estado = 'ACTIVO',
        _deleted_at = NULL, _updated_at = now(), _user_update = EXCLUDED._user_created
    `);
    await queryRunner.query(`
      INSERT INTO seguridad.permiso (modulo_id, codigo, descripcion, estado, _created_at, _updated_at, _deleted_at, _user_created)
      SELECT modulo.id, p.codigo, p.descripcion, 'ACTIVO', now(), now(), NULL, actor.id
      FROM (VALUES
        ('TRAMITE_VER', 'Consultar expedientes de trámite.'),
        ('TRAMITE_CREAR', 'Registrar expedientes de trámite.'),
        ('TRAMITE_EDITAR', 'Editar expedientes de trámite.'),
        ('TRAMITE_ESTADO', 'Cambiar estado de expedientes de trámite.'),
        ('TIPO_TRAMITE_VER', 'Consultar tipos de trámite.'),
        ('TIPO_TRAMITE_CREAR', 'Registrar tipos de trámite.'),
        ('PAGO_VER', 'Consultar pagos de trámites.'),
        ('PAGO_GESTIONAR', 'Registrar y gestionar pagos de trámites.')
      ) AS p(codigo, descripcion)
      CROSS JOIN (SELECT id FROM seguridad.usuario WHERE username = 'alvaro.choque' AND _deleted_at IS NULL LIMIT 1) actor
      CROSS JOIN (SELECT id FROM seguridad.modulo WHERE codigo = 'TRAMITES' AND _deleted_at IS NULL LIMIT 1) modulo
      ON CONFLICT (codigo) DO UPDATE SET descripcion = EXCLUDED.descripcion,
        modulo_id = EXCLUDED.modulo_id, estado = 'ACTIVO', _deleted_at = NULL,
        _updated_at = now(), _user_update = EXCLUDED._user_created
    `);
    await queryRunner.query(`
      INSERT INTO seguridad.rol_modulo_permiso (
        rol_id, modulo_id, permiso_id, estado, created_at, updated_at, deleted_at, user_created
      )
      SELECT r.id, m.id, p.id, 'ACTIVO', now(), now(), NULL, actor.id
      FROM seguridad.rol r
      INNER JOIN seguridad.permiso p ON p._deleted_at IS NULL
      INNER JOIN seguridad.modulo m ON m.id = p.modulo_id AND m.codigo = 'TRAMITES'
      CROSS JOIN (SELECT id FROM seguridad.usuario WHERE username = 'alvaro.choque' AND _deleted_at IS NULL LIMIT 1) actor
      WHERE r.codigo = 'ADMINISTRADOR'
        AND p.codigo IN ('TRAMITE_VER', 'TRAMITE_CREAR', 'TRAMITE_EDITAR', 'TRAMITE_ESTADO', 'TIPO_TRAMITE_VER', 'TIPO_TRAMITE_CREAR', 'PAGO_VER', 'PAGO_GESTIONAR')
      ON CONFLICT (rol_id, modulo_id, permiso_id) DO UPDATE SET
        estado = 'ACTIVO', deleted_at = NULL, updated_at = now(), user_update = EXCLUDED.user_created
    `);

    // Tablas retiradas por no formar parte del modelo de trámites VUT acordado.
    await queryRunner.query(`DROP TABLE IF EXISTS tramite.tramite_adjuntos CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite_vut.cotizacion_detalle CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite_vut.cotizacion CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite_vut.derivacion CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite_vut.entrega CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite_vut.entrega_tramite CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite_vut.ingreso_tramite CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite_vut.liquidacion_detalle CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite_vut.requisito_entregado CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite_vut.tramite_adjunto CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS pago.aplicacion_pago CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite_vut.liquidacion CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite.tramite CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS tramite.tipo_tramite CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS pago.pago CASCADE`);

    await queryRunner.query(`
      CREATE TABLE tramite.tipo_tramite (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        nombre varchar(150) NOT NULL,
        descripcion text,
        estado varchar(20) NOT NULL DEFAULT 'ACTIVO',
        _created_at timestamptz NOT NULL DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid NOT NULL,
        _user_update uuid,
        _user_delete uuid,
        CONSTRAINT uq_tipo_tramite_nombre UNIQUE (nombre)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE tramite.tramite (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        tipo_tramite_id uuid NOT NULL REFERENCES tramite.tipo_tramite(id) ON DELETE RESTRICT,
        fecha_ingreso date NOT NULL DEFAULT CURRENT_DATE,
        nro_tramite varchar(30) NOT NULL,
        persona_natural_id uuid REFERENCES catalogo.persona_natural(id) ON DELETE RESTRICT,
        persona_juridica_id uuid REFERENCES catalogo.persona_juridica(id) ON DELETE RESTRICT,
        gestion integer NOT NULL,
        observaciones text,
        estado_tramite varchar(40) NOT NULL DEFAULT 'REGISTRADO',
        estado varchar(20) NOT NULL DEFAULT 'ACTIVO',
        _created_at timestamptz NOT NULL DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid NOT NULL,
        _user_update uuid,
        _user_delete uuid,
        CONSTRAINT uq_tramite_nro_tramite UNIQUE (nro_tramite),
        CONSTRAINT ck_tramite_solicitante_unico CHECK (
          (persona_natural_id IS NULL) <> (persona_juridica_id IS NULL)
        )
      )
    `);
    // Opciones de entrada que presenta el formulario VUT (Trámites / Tributaria).
    await queryRunner.query(`
      INSERT INTO tramite.tipo_tramite (
        nombre, descripcion, estado, _created_at, _user_created
      )
      SELECT opciones.nombre, opciones.descripcion, 'ACTIVO', now(), actor.id
      FROM (VALUES
        ('Trámites', 'Solicitudes de servicios, certificaciones y atención en unidades.'),
        ('Tributaria', 'Registro de transmisiones, revisión y documentos tributarios.')
      ) AS opciones(nombre, descripcion)
      CROSS JOIN (
        SELECT id FROM seguridad.usuario WHERE _deleted_at IS NULL ORDER BY _created_at LIMIT 1
      ) actor
      ON CONFLICT (nombre) DO NOTHING
    `);
    await queryRunner.query(`
      CREATE TABLE tramite_vut.ingreso_tramite (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        tramite_id uuid NOT NULL REFERENCES tramite.tramite(id) ON DELETE RESTRICT,
        arancel_detalle_id uuid NOT NULL REFERENCES arancel.arancel_detalle(id) ON DELETE RESTRICT,
        fecha date NOT NULL DEFAULT CURRENT_DATE,
        observacion text,
        estado varchar(20) NOT NULL DEFAULT 'ACTIVO',
        _created_at timestamptz NOT NULL DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid NOT NULL,
        _user_update uuid,
        _user_delete uuid
      )
    `);
    await queryRunner.query(`
      CREATE TABLE tramite_vut.liquidacion (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        ingreso_tramite_id uuid NOT NULL REFERENCES tramite_vut.ingreso_tramite(id) ON DELETE RESTRICT,
        nro_liquidacion varchar(30) NOT NULL,
        fecha date NOT NULL DEFAULT CURRENT_DATE,
        monto_total numeric(14,2) NOT NULL,
        observacion text,
        estado_liquidacion varchar(30) NOT NULL DEFAULT 'PENDIENTE',
        estado varchar(20) NOT NULL DEFAULT 'ACTIVO',
        _created_at timestamptz NOT NULL DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid NOT NULL,
        _user_update uuid,
        _user_delete uuid,
        CONSTRAINT uq_vut_nro_liquidacion UNIQUE (nro_liquidacion)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE tramite_vut.requisitos (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        arancel_detalle_id uuid NOT NULL REFERENCES arancel.arancel_detalle(id) ON DELETE RESTRICT,
        requisito_id uuid NOT NULL REFERENCES catalogo.requisito(id) ON DELETE RESTRICT,
        entregado boolean NOT NULL DEFAULT false,
        observacion text,
        estado varchar(20) NOT NULL DEFAULT 'ACTIVO',
        _created_at timestamptz NOT NULL DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid NOT NULL,
        _user_update uuid,
        _user_delete uuid,
        CONSTRAINT uq_vut_requisito_arancel_detalle UNIQUE (arancel_detalle_id, requisito_id)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE tramite_vut.detalle_liquidacion (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        liquidacion_id uuid NOT NULL REFERENCES tramite_vut.liquidacion(id) ON DELETE CASCADE,
        arancel_detalle_id uuid NOT NULL REFERENCES arancel.arancel_detalle(id) ON DELETE RESTRICT,
        cantidad integer NOT NULL,
        precio_unitario numeric(14,2) NOT NULL,
        sub_total numeric(14,2) NOT NULL,
        codigo_certificado varchar(80),
        codigo_resolucion varchar(80),
        rango_vendidos varchar(100),
        observacion text,
        estado varchar(20) NOT NULL DEFAULT 'ACTIVO',
        _created_at timestamptz NOT NULL DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid NOT NULL,
        _user_update uuid,
        _user_delete uuid
      )
    `);
    await queryRunner.query(`
      CREATE TABLE pago.pago (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        tramite_id uuid NOT NULL REFERENCES tramite.tramite(id) ON DELETE RESTRICT,
        cuenta_bancaria_id uuid NOT NULL REFERENCES catalogo.cuenta_bancaria(id) ON DELETE RESTRICT,
        monto numeric(14,2) NOT NULL,
        fecha date NOT NULL,
        nro_comprobante varchar(80),
        nro_transaccion varchar(80),
        observacion text,
        estado varchar(30) NOT NULL DEFAULT 'PENDIENTE',
        _created_at timestamptz NOT NULL DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid NOT NULL,
        _user_update uuid,
        _user_delete uuid
      )
    `);
  }

  async down(_queryRunner: QueryRunner): Promise<void> {
    throw new Error('La migración elimina tablas heredadas y datos; el esquema anterior debe restaurarse desde respaldo.');
  }
}
