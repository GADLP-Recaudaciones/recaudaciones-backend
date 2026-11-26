import { MigrationInterface, QueryRunner } from 'typeorm';

/** Completa permiso.modulo_id y alinea la matriz rol–módulo–permiso al módulo dueño. */
export class BackfillPermisoModulo1795500000000 implements MigrationInterface {
  name = 'BackfillPermisoModulo1795500000000';

  private readonly permisosPorModulo: ReadonlyArray<readonly [string, string]> =
    [
      ['USUARIOS', 'USUARIO_VER'],
      ['USUARIOS', 'USUARIO_CREAR'],
      ['USUARIOS', 'USUARIO_EDITAR'],
      ['USUARIOS', 'USUARIO_ESTADO'],
      ['USUARIOS', 'USUARIO_ASIGNAR_ROL'],
      ['ROLES', 'ROL_VER'],
      ['ROLES', 'ROL_CREAR'],
      ['ROLES', 'ROL_EDITAR'],
      ['ROLES', 'ROL_ESTADO'],
      ['ROLES', 'ROL_ASIGNAR_PERMISO'],
      ['MODULOS', 'MODULO_VER'],
      ['MODULOS', 'MODULO_CREAR'],
      ['MODULOS', 'MODULO_EDITAR'],
      ['MODULOS', 'MODULO_ESTADO'],
      ['PERMISOS', 'PERMISO_VER'],
      ['PERMISOS', 'PERMISO_CREAR'],
      ['PERMISOS', 'PERMISO_EDITAR'],
      ['PERMISOS', 'PERMISO_ESTADO'],
      ['SESIONES', 'SESION_VER'],
      ['SESIONES', 'SESION_CERRAR'],
      ['UNIDADES_ORGANIZACIONALES', 'UNIDAD_ORGANIZACIONAL_VER'],
      ['UNIDADES_ORGANIZACIONALES', 'UNIDAD_ORGANIZACIONAL_CREAR'],
      ['UNIDADES_ORGANIZACIONALES', 'UNIDAD_ORGANIZACIONAL_EDITAR'],
      ['UNIDADES_ORGANIZACIONALES', 'UNIDAD_ORGANIZACIONAL_ESTADO'],
      ['CATALOGOS', 'BANCO_VER'],
      ['CATALOGOS', 'BANCO_GESTIONAR'],
      ['CATALOGOS', 'CUENTA_BANCARIA_VER'],
      ['CATALOGOS', 'CUENTA_BANCARIA_GESTIONAR'],
      ['CATALOGOS', 'REQUISITO_VER'],
      ['CATALOGOS', 'REQUISITO_GESTIONAR'],
      ['CATALOGOS', 'PERSONA_NATURAL_VER'],
      ['CATALOGOS', 'PERSONA_NATURAL_GESTIONAR'],
      ['CATALOGOS', 'PERSONA_JURIDICA_VER'],
      ['CATALOGOS', 'PERSONA_JURIDICA_GESTIONAR'],
      ['CATALOGOS', 'UFV_VER'],
      ['CATALOGOS', 'UFV_GESTIONAR'],
      ['CATALOGOS', 'CALENDARIO_VER'],
      ['CATALOGOS', 'CALENDARIO_GESTIONAR'],
      ['ARANCELES', 'ARANCEL_TIPO_VER'],
      ['ARANCELES', 'ARANCEL_TIPO_GESTIONAR'],
      ['ARANCELES', 'UNIDAD_EJECUTORA_VER'],
      ['ARANCELES', 'UNIDAD_EJECUTORA_GESTIONAR'],
      ['ARANCELES', 'ARANCEL_GENERAL_VER'],
      ['ARANCELES', 'ARANCEL_GENERAL_GESTIONAR'],
      ['ARANCELES', 'ARANCEL_DETALLE_VER'],
      ['ARANCELES', 'ARANCEL_DETALLE_GESTIONAR'],
      ['ARANCELES', 'ARANCEL_TARIFA_VER'],
      ['ARANCELES', 'ARANCEL_TARIFA_GESTIONAR'],
      ['ARANCELES', 'ARANCEL_REQUISITO_VER'],
      ['ARANCELES', 'ARANCEL_REQUISITO_GESTIONAR'],
      ['TRAMITES', 'TRAMITE_VER'],
      ['TRAMITES', 'TRAMITE_CREAR'],
      ['TRAMITES', 'TRAMITE_EDITAR'],
      ['TRAMITES', 'TRAMITE_ESTADO'],
      ['TRAMITES', 'TIPO_TRAMITE_VER'],
      ['TRAMITES', 'TIPO_TRAMITE_CREAR'],
      ['TRAMITES', 'PAGO_VER'],
      ['TRAMITES', 'PAGO_GESTIONAR'],
    ];

  async up(queryRunner: QueryRunner): Promise<void> {
    const moduloCodigos = [
      ...new Set(this.permisosPorModulo.map(([modulo]) => modulo)),
    ];
    const modulosEncontrados = (await queryRunner.query(
      `SELECT codigo FROM seguridad.modulo
       WHERE codigo = ANY($1::text[]) AND _deleted_at IS NULL`,
      [moduloCodigos],
    )) as { codigo: string }[];
    const modulosFaltantes = moduloCodigos.filter(
      (codigo) =>
        !modulosEncontrados.some((modulo) => modulo.codigo === codigo),
    );
    if (modulosFaltantes.length) {
      throw new Error(
        `Faltan módulos de seguridad requeridos: ${modulosFaltantes.join(', ')}`,
      );
    }

    const actores = (await queryRunner.query(`
      SELECT id FROM seguridad.usuario
      WHERE username = 'alvaro.choque' AND estado = 'ACTIVO' AND _deleted_at IS NULL
    `)) as { id: string }[];
    if (actores.length !== 1) {
      throw new Error(
        'Se requiere exactamente un usuario activo alvaro.choque para auditar el backfill.',
      );
    }
    const actorId = actores[0].id;

    const codigosEsperados = this.permisosPorModulo.map(
      ([, permiso]) => permiso,
    );
    const permisosEncontrados = (await queryRunner.query(
      `SELECT codigo FROM seguridad.permiso
       WHERE codigo = ANY($1::text[]) AND _deleted_at IS NULL`,
      [codigosEsperados],
    )) as { codigo: string }[];
    const permisosFaltantes = codigosEsperados.filter(
      (codigo) =>
        !permisosEncontrados.some((permiso) => permiso.codigo === codigo),
    );
    if (permisosFaltantes.length) {
      throw new Error(
        `Faltan permisos esperados en seguridad.permiso: ${permisosFaltantes.join(', ')}`,
      );
    }

    const filasMapeo = this.permisosPorModulo
      .map(([modulo, permiso]) => `('${modulo}', '${permiso}')`)
      .join(',\n');
    await queryRunner.query(
      `WITH mapeo(modulo_codigo, permiso_codigo) AS (
        VALUES ${filasMapeo}
      )
      UPDATE seguridad.permiso permiso
      SET modulo_id = modulo.id,
          _updated_at = now(),
          _user_update = $1
      FROM mapeo
      INNER JOIN seguridad.modulo modulo
        ON modulo.codigo = mapeo.modulo_codigo
       AND modulo._deleted_at IS NULL
      WHERE permiso.codigo = mapeo.permiso_codigo
        AND permiso._deleted_at IS NULL
        AND permiso.modulo_id IS DISTINCT FROM modulo.id`,
      [actorId],
    );

    const sinModulo = (await queryRunner.query(`
      SELECT codigo FROM seguridad.permiso
      WHERE modulo_id IS NULL AND _deleted_at IS NULL
      ORDER BY codigo
    `)) as { codigo: string }[];
    if (sinModulo.length) {
      throw new Error(
        `Hay permisos activos sin modulo_id: ${sinModulo.map((item) => item.codigo).join(', ')}`,
      );
    }

    const modulosHuerfanos = (await queryRunner.query(`
      SELECT permiso.codigo
      FROM seguridad.permiso permiso
      LEFT JOIN seguridad.modulo modulo ON modulo.id = permiso.modulo_id
      WHERE permiso._deleted_at IS NULL AND modulo.id IS NULL
    `)) as { codigo: string }[];
    if (modulosHuerfanos.length) {
      throw new Error(
        `Hay permisos activos con modulo_id inexistente: ${modulosHuerfanos.map((item) => item.codigo).join(', ')}`,
      );
    }

    // Desactiva asignaciones cuyo módulo difiere del módulo dueño del permiso.
    await queryRunner.query(
      `UPDATE seguridad.rol_modulo_permiso asignacion
       SET estado = 'INACTIVO',
           deleted_at = now(),
           updated_at = now(),
           user_update = $1,
           user_deleted = $1
       FROM seguridad.permiso permiso
       WHERE asignacion.permiso_id = permiso.id
         AND asignacion.modulo_id <> permiso.modulo_id
         AND asignacion.deleted_at IS NULL`,
      [actorId],
    );

    // Reconstruye el acceso total del rol ADMINISTRADOR por módulo real del permiso.
    await queryRunner.query(
      `INSERT INTO seguridad.rol_modulo_permiso (
         rol_id, modulo_id, permiso_id, estado,
         created_at, updated_at, deleted_at, user_created
       )
       SELECT rol.id, permiso.modulo_id, permiso.id, 'ACTIVO', now(), now(), NULL, $1
       FROM seguridad.rol rol
       INNER JOIN seguridad.permiso permiso ON permiso._deleted_at IS NULL
       WHERE rol.codigo = 'ADMINISTRADOR' AND rol._deleted_at IS NULL
       ON CONFLICT (rol_id, modulo_id, permiso_id) DO UPDATE SET
         estado = 'ACTIVO',
         deleted_at = NULL,
         updated_at = now(),
         user_update = EXCLUDED.user_created,
         user_deleted = NULL`,
      [actorId],
    );

    const asignacionesInconsistentes = (await queryRunner.query(`
      SELECT asignacion.rol_id, asignacion.modulo_id, asignacion.permiso_id
      FROM seguridad.rol_modulo_permiso asignacion
      INNER JOIN seguridad.permiso permiso ON permiso.id = asignacion.permiso_id
      WHERE asignacion.deleted_at IS NULL
        AND asignacion.modulo_id <> permiso.modulo_id
    `)) as unknown[];
    if (asignacionesInconsistentes.length) {
      throw new Error(
        'Quedaron asignaciones activas cuyo módulo difiere del módulo dueño del permiso.',
      );
    }
  }

  down(): Promise<void> {
    return Promise.reject(
      new Error(
        'El backfill de modulo_id es una corrección de datos de negocio y no se revierte automáticamente.',
      ),
    );
  }
}
