import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedSeguridad1795400000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO seguridad.usuario (
        username, email, ci, estado, _created_at, _updated_at, _deleted_at,
        _user_created
      )
      VALUES
        ('alvaro.choque', 'alvaro.choque@lapaz.gob.bo', '123456', 'ACTIVO', now(), now(), NULL, NULL),
        ('missael.apaza', 'missael.apaza@lapaz.gob.bo', '1234567', 'ACTIVO', now(), now(), NULL, NULL),
        ('ronald.quispe', 'ronald.quispe@lapaz.gob.bo', '12345678', 'ACTIVO', now(), now(), NULL, NULL)
      ON CONFLICT (username) DO UPDATE SET
        email = EXCLUDED.email,
        ci = EXCLUDED.ci,
        estado = 'ACTIVO',
        _updated_at = now(),
        _deleted_at = NULL
    `);

    await queryRunner.query(`
      INSERT INTO seguridad.rol (codigo, descripcion, estado, _user_created)
      SELECT 'ADMINISTRADOR', 'Acceso administrativo completo al sistema.', 'ACTIVO', u.id
      FROM seguridad.usuario u
      WHERE u.username = 'alvaro.choque' AND u._deleted_at IS NULL
      ON CONFLICT (codigo) DO UPDATE SET
        estado = 'ACTIVO', _deleted_at = NULL, _updated_at = now(),
        _user_update = EXCLUDED._user_created
    `);

    await queryRunner.query(`
      INSERT INTO seguridad.modulo (
        nombre, codigo, descripcion, ruta, estado, _created_at, _updated_at,
        _deleted_at, _user_created
      )
      SELECT m.nombre, m.codigo, m.descripcion, m.ruta, 'ACTIVO', now(), now(), NULL, actor.id
      FROM (VALUES
        ('Usuarios', 'USUARIOS', 'Administración de usuarios.', '/seguridad/usuarios'),
        ('Roles', 'ROLES', 'Roles y asignación de permisos.', '/seguridad/roles'),
        ('Módulos', 'MODULOS', 'Catálogo de módulos y rutas.', '/seguridad/modulos'),
        ('Permisos', 'PERMISOS', 'Acciones autorizables.', '/seguridad/permisos'),
        ('Sesiones', 'SESIONES', 'Sesiones de usuarios.', '/seguridad/sesiones'),
        ('Unidades organizacionales', 'UNIDADES_ORGANIZACIONALES', 'Estructura institucional.', '/seguridad/unidades-organizacionales'),
        ('Catálogos', 'CATALOGOS', 'Catálogos institucionales.', '/catalogo'),
        ('Trámites', 'TRAMITES', 'Atención, seguimiento y pagos de expedientes.', '/tramites'),
        ('Aranceles', 'ARANCELES', 'Administración de aranceles.', '/arancel')
      ) AS m(nombre, codigo, descripcion, ruta)
      CROSS JOIN (SELECT id FROM seguridad.usuario WHERE username = 'alvaro.choque' AND _deleted_at IS NULL) actor
      ON CONFLICT (codigo) DO UPDATE SET
        nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion,
        ruta = EXCLUDED.ruta, estado = 'ACTIVO', _deleted_at = NULL,
        _updated_at = now(), _user_update = EXCLUDED._user_created
    `);

    await queryRunner.query(`
      INSERT INTO seguridad.permiso (
        modulo_id, codigo, descripcion, estado, _created_at, _updated_at,
        _deleted_at, _user_created
      )
      SELECT m.id, p.codigo, p.descripcion, 'ACTIVO', now(), now(), NULL, actor.id
      FROM (VALUES
        ('USUARIOS', 'USUARIO_VER', 'Consultar usuarios.'), ('USUARIOS', 'USUARIO_CREAR', 'Registrar usuarios.'),
        ('USUARIOS', 'USUARIO_EDITAR', 'Editar usuarios.'), ('USUARIOS', 'USUARIO_ESTADO', 'Cambiar estado de usuarios.'),
        ('USUARIOS', 'USUARIO_ASIGNAR_ROL', 'Asignar roles a usuarios.'),
        ('ROLES', 'ROL_VER', 'Consultar roles.'), ('ROLES', 'ROL_CREAR', 'Registrar roles.'),
        ('ROLES', 'ROL_EDITAR', 'Editar roles.'), ('ROLES', 'ROL_ESTADO', 'Cambiar estado de roles.'),
        ('ROLES', 'ROL_ASIGNAR_PERMISO', 'Asignar permisos a roles.'),
        ('MODULOS', 'MODULO_VER', 'Consultar módulos.'), ('MODULOS', 'MODULO_CREAR', 'Registrar módulos.'),
        ('MODULOS', 'MODULO_EDITAR', 'Editar módulos.'), ('MODULOS', 'MODULO_ESTADO', 'Cambiar estado de módulos.'),
        ('PERMISOS', 'PERMISO_VER', 'Consultar permisos.'), ('PERMISOS', 'PERMISO_CREAR', 'Registrar permisos.'),
        ('PERMISOS', 'PERMISO_EDITAR', 'Editar permisos.'), ('PERMISOS', 'PERMISO_ESTADO', 'Cambiar estado de permisos.'),
        ('SESIONES', 'SESION_VER', 'Consultar sesiones.'), ('SESIONES', 'SESION_CERRAR', 'Cerrar sesiones.'),
        ('UNIDADES_ORGANIZACIONALES', 'UNIDAD_ORGANIZACIONAL_VER', 'Consultar unidades organizacionales.'),
        ('UNIDADES_ORGANIZACIONALES', 'UNIDAD_ORGANIZACIONAL_CREAR', 'Registrar unidades organizacionales.'),
        ('UNIDADES_ORGANIZACIONALES', 'UNIDAD_ORGANIZACIONAL_EDITAR', 'Editar unidades organizacionales.'),
        ('UNIDADES_ORGANIZACIONALES', 'UNIDAD_ORGANIZACIONAL_ESTADO', 'Cambiar estado de unidades organizacionales.'),
        ('CATALOGOS', 'BANCO_VER', 'Consultar bancos.'), ('CATALOGOS', 'BANCO_GESTIONAR', 'Gestionar bancos.'),
        ('CATALOGOS', 'CUENTA_BANCARIA_VER', 'Consultar cuentas bancarias.'),
        ('CATALOGOS', 'CUENTA_BANCARIA_GESTIONAR', 'Gestionar cuentas bancarias.'),
        ('CATALOGOS', 'REQUISITO_VER', 'Consultar requisitos.'), ('CATALOGOS', 'REQUISITO_GESTIONAR', 'Gestionar requisitos.'),
        ('CATALOGOS', 'PERSONA_NATURAL_VER', 'Consultar personas naturales.'),
        ('CATALOGOS', 'PERSONA_NATURAL_GESTIONAR', 'Gestionar personas naturales.'),
        ('CATALOGOS', 'PERSONA_JURIDICA_VER', 'Consultar personas jurídicas.'),
        ('CATALOGOS', 'PERSONA_JURIDICA_GESTIONAR', 'Gestionar personas jurídicas.'),
        ('CATALOGOS', 'UFV_VER', 'Consultar valores UFV.'), ('CATALOGOS', 'UFV_GESTIONAR', 'Gestionar valores UFV.'),
        ('CATALOGOS', 'CALENDARIO_VER', 'Consultar calendario.'), ('CATALOGOS', 'CALENDARIO_GESTIONAR', 'Gestionar calendario.'),
        ('ARANCELES', 'ARANCEL_TIPO_VER', 'Consultar tipos de arancel.'), ('ARANCELES', 'ARANCEL_TIPO_GESTIONAR', 'Gestionar tipos de arancel.'),
        ('ARANCELES', 'UNIDAD_EJECUTORA_VER', 'Consultar unidades ejecutoras.'), ('ARANCELES', 'UNIDAD_EJECUTORA_GESTIONAR', 'Gestionar unidades ejecutoras.'),
        ('ARANCELES', 'ARANCEL_GENERAL_VER', 'Consultar aranceles generales.'), ('ARANCELES', 'ARANCEL_GENERAL_GESTIONAR', 'Gestionar aranceles generales.'),
        ('ARANCELES', 'ARANCEL_DETALLE_VER', 'Consultar detalles de arancel.'), ('ARANCELES', 'ARANCEL_DETALLE_GESTIONAR', 'Gestionar detalles de arancel.'),
        ('ARANCELES', 'ARANCEL_TARIFA_VER', 'Consultar tarifas.'), ('ARANCELES', 'ARANCEL_TARIFA_GESTIONAR', 'Gestionar tarifas.'),
        ('ARANCELES', 'ARANCEL_REQUISITO_VER', 'Consultar requisitos de arancel.'), ('ARANCELES', 'ARANCEL_REQUISITO_GESTIONAR', 'Gestionar requisitos de arancel.'),
        ('TRAMITES', 'TRAMITE_VER', 'Consultar trámites.'), ('TRAMITES', 'TRAMITE_CREAR', 'Registrar trámites.'),
        ('TRAMITES', 'TRAMITE_EDITAR', 'Editar trámites.'), ('TRAMITES', 'TRAMITE_ESTADO', 'Cambiar estado de trámites.'),
        ('TRAMITES', 'TIPO_TRAMITE_VER', 'Consultar tipos de trámite.'), ('TRAMITES', 'TIPO_TRAMITE_CREAR', 'Registrar tipos de trámite.'),
        ('TRAMITES', 'TIPO_TRAMITE_EDITAR', 'Editar tipos de trámite.'), ('TRAMITES', 'TIPO_TRAMITE_ESTADO', 'Activar e inactivar tipos de trámite.'),
        ('TRAMITES', 'PAGO_VER', 'Consultar pagos de trámites.'), ('TRAMITES', 'PAGO_GESTIONAR', 'Registrar y gestionar pagos de trámites.')
      ) AS p(modulo_codigo, codigo, descripcion)
      INNER JOIN seguridad.modulo m
        ON m.codigo = p.modulo_codigo AND m._deleted_at IS NULL
      CROSS JOIN (SELECT id FROM seguridad.usuario WHERE username = 'alvaro.choque' AND _deleted_at IS NULL) actor
      ON CONFLICT (codigo) DO UPDATE SET
        modulo_id = EXCLUDED.modulo_id, descripcion = EXCLUDED.descripcion,
        estado = 'ACTIVO', _deleted_at = NULL,
        _updated_at = now(), _user_update = EXCLUDED._user_created
    `);

    await queryRunner.query(`
      INSERT INTO seguridad.usuario_rol (
        usuario_id, rol_id, estado, _created_at, _updated_at, _deleted_at, _user_created
      )
      SELECT u.id, r.id, 'ACTIVO', now(), now(), NULL, actor.id
      FROM seguridad.usuario u
      CROSS JOIN seguridad.rol r
      CROSS JOIN (SELECT id FROM seguridad.usuario WHERE username = 'alvaro.choque' AND _deleted_at IS NULL) actor
      WHERE u.username IN ('alvaro.choque', 'missael.apaza', 'ronald.quispe')
        AND u._deleted_at IS NULL AND r.codigo = 'ADMINISTRADOR' AND r._deleted_at IS NULL
      ON CONFLICT (usuario_id, rol_id) DO UPDATE SET
        estado = 'ACTIVO', _deleted_at = NULL, _updated_at = now(), _user_update = EXCLUDED._user_created
    `);

    await queryRunner.query(`
      INSERT INTO seguridad.rol_modulo_permiso (
        rol_id, modulo_id, permiso_id, estado, created_at, updated_at,
        deleted_at, user_created
      )
      SELECT r.id, p.modulo_id, p.id, 'ACTIVO', now(), now(), NULL, actor.id
      FROM seguridad.rol r
      INNER JOIN seguridad.permiso p ON p._deleted_at IS NULL
      CROSS JOIN (SELECT id FROM seguridad.usuario WHERE username = 'alvaro.choque' AND _deleted_at IS NULL) actor
      WHERE r.codigo = 'ADMINISTRADOR' AND r._deleted_at IS NULL
      ON CONFLICT (rol_id, modulo_id, permiso_id) DO UPDATE SET
        estado = 'ACTIVO', deleted_at = NULL, updated_at = now(), user_update = EXCLUDED.user_created
    `);

    // Usuario responsable de crear los registros.
    // Debe existir previamente en seguridad.usuario.

    const resultado: unknown = await queryRunner.query(
      `
  SELECT id
  FROM seguridad.usuario
  WHERE username = $1
    AND estado = 'ACTIVO'
    AND _deleted_at IS NULL
  `,
      ['missael.apaza'],
    );

    if (!Array.isArray(resultado)) {
      throw new Error('Resultado inesperado al buscar el usuario');
    }

    const usuarios = resultado as { id: string }[];

    if (usuarios.length !== 1) {
      throw new Error(
        'No se encontró exactamente un usuario activo y no eliminado con username missael.apaza',
      );
    }

    const usuarioId = usuarios[0].id;

    // 1. Insertar las unidades organizacionales.
    // Los códigos corresponden a las siglas originales.

    await queryRunner.query(
      `
      INSERT INTO seguridad.unidad_organizacional (
        codigo,
        nombre,
        tipo,
        gestion,
        unidad_superior_id,
        estado,
        _created_at,
        _updated_at,
        _deleted_at,
        _user_created
      )
      VALUES
        ('DG', 'DESPACHO DEL GOBERNADOR', 'GOBERNACION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SED', 'SECRETARÍA EJECUTIVA DEPARTAMENTAL', 'SECRETARIA', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UDOT', 'UNIDAD DE DESARROLLO ORGANIZACIONAL Y TECNOLOGÍAS', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGP', 'DIRECCIÓN DE GABINETE Y PROTOCOLO', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DAG', 'DIRECCIÓN DE ADMINISTRACIÓN GENERAL', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UB', 'UNIDAD DE BIENES', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DT', 'DIRECCIÓN DE TRANSPARENCIA', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DC', 'DIRECCIÓN DE COMUNICACIÓN', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UAI', 'UNIDAD DE AUDITORIA INTERNA', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('NG', 'NOTARÍA DE GOBIERNO', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('ADC', 'AGENCIA DEPARTAMENTAL DE COOPERACIÓN', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGRH', 'DIRECCIÓN DE GESTIÓN DE RECURSOS HUMANOS', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UAP', 'UNIDAD DE ADMINISTRACIÓN DE PERSONAL', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SDDEPT', 'SECRETARÍA DEPARTAMENTAL DE DESARROLLO ECONÓMICO, PRODUCTIVO Y TURÍSTICO', 'SECRETARIA', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('USG', 'UNIDAD DE SERVICIOS GENERALES', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SP', 'SUBGOBERNADORES PROVINCIALES', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('RGEA', 'REPRESENTANTE GOBERNACIÓN EL ALTO', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DEPDD', 'DIRECCIÓN ESPECIAL DE PLANIFICACIÓN Y DESARROLLO DEPARTAMENTAL', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEPECDT', 'UNIDAD ESPECIAL DE PLANIFICACIÓN ESTRATÉGICA, CONTROL Y DESARROLLO TERRITORIAL', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEOTGL', 'UNIDAD ESPECIAL DE ORDENAMIENTO TERRITORIAL Y GESTIÓN DE LÍMITES', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DEF', 'DIRECCIÓN ESPECIAL DE FINANZAS', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEP', 'UNIDAD ESPECIAL DE PRESUPUESTOS', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEC', 'UNIDAD ESPECIAL DE CONTABILIDAD', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UETCPR', 'UNIDAD ESPECIAL DE TESORERÍA, CRÉDITO PÚBLICO Y RECAUDACIONES', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DEJ', 'DIRECCIÓN ESPECIAL JURÍDICA', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEGAJ', 'UNIDAD ESPECIAL DE GESTIÓN Y ANÁLISIS JURÍDICO', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEPJ', 'UNIDAD ESPECIAL DE PERSONERÍAS JURÍDICAS', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UELC', 'UNIDAD ESPECIAL DE LICITACIONES Y CONTRATACIONES', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DECDPSP', 'DIRECCIÓN ESPECIAL DE COORDINACIÓN DEPARTAMENTAL, PROVINCIAL Y SEGURIDAD PÚBLICA', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DEGITD', 'DIRECCIÓN ESPECIAL DE GESTIÓN INTEGRAL DE TRANSPORTE DEPARTAMENTAL', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DDPS', 'DIRECCIÓN DE DESARROLLO PRODUCTIVO SOSTENIBLE', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DPTC', 'DIRECCIÓN DE PROMOCIÓN TURÍSTICA Y CULTURAS', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGHMEA', 'DIRECCIÓN DE GESTIÓN DE HIDROCARBUROS, MINERIA Y ENERGÍAS ALTERNATIVAS', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SDIOP', 'SECRETARÍA DEPARTAMENTAL DE INFRAESTRUCTURA Y OBRAS PÚBLICAS', 'SECRETARIA', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGIRE', 'DIRECCIÓN DE GESTIÓN INTEGRAL DE RIESGOS Y EMERGENCIAS', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGII', 'DIRECCIÓN DE GESTIÓN DE INVERSIONES E INFRAESTRUCTURA', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SDS', 'SECRETARÍA DEPARTAMENTAL DE SALUD', 'SECRETARIA', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGH', 'DIRECCIÓN DE GESTIÓN HOSPITALARIA', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGSDS', 'DIRECCIÓN DE GESTIÓN DEL SISTEMA DEPARTAMENTAL DE SALUD', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SDPMTGA', 'SECRETARÍA DEPARTAMENTAL DE PROTECCIÓN A LA MADRE TIERRA Y GESTIÓN AMBIENTAL', 'SECRETARIA', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGA', 'DIRECCIÓN DE GESTIÓN AMBIENTAL', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DCCGRH', 'DIRECCIÓN DE CAMBIO CLIMÁTICO Y GESTIÓN DE RECURSOS HÍDRICOS', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SDGS', 'SECRETARÍA DEPARTAMENTAL DE GESTIÓN SOCIAL', 'SECRETARIA', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DDGS', 'DIRECCIÓN DE DESARROLLO Y GESTIÓN SOCIAL', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DPS', 'DIRECCIÓN DE POLITICA SOCIAL', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DCODEPEDIS', 'DIRECCIÓN DE CODEPEDIS', 'DIRECCION', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UDP', 'UNIDAD DE DESARROLLO DE PERSONAL', 'UNIDAD', 2026, NULL, 'ACTIVO', now(), now(), NULL, $1)

      ON CONFLICT (codigo) DO UPDATE SET
        nombre = EXCLUDED.nombre,
        tipo = EXCLUDED.tipo,
        gestion = EXCLUDED.gestion,
        estado = 'ACTIVO',
        _deleted_at = NULL,
        _updated_at = now()
      `,
      [usuarioId],
    );

    // 2. Establecer las relaciones jerárquicas.
    // Se utilizan los códigos para recuperar los UUID.

    await queryRunner.query(`
      UPDATE seguridad.unidad_organizacional hijo
      SET unidad_superior_id = padre.id
      FROM seguridad.unidad_organizacional padre
      WHERE
        (
          (hijo.codigo IN (
            'SED', 'DGP', 'DT', 'DC', 'NG', 'ADC', 'SP', 'RGEA'
          ) AND padre.codigo = 'DG')

          OR

          (hijo.codigo IN (
            'UDOT', 'DAG', 'DGRH', 'SDDEPT',
            'DEPDD', 'DEF', 'DEJ', 'DECDPSP',
            'DEGITD', 'SDIOP', 'SDS',
            'SDPMTGA', 'SDGS'
          ) AND padre.codigo = 'SED')

          OR

          (hijo.codigo IN ('UB', 'USG') AND padre.codigo = 'DAG')

          OR

          (hijo.codigo IN ('UAP', 'UDP') AND padre.codigo = 'DGRH')

          OR

          (hijo.codigo IN ('UEPECDT', 'UEOTGL') AND padre.codigo = 'DEPDD')

          OR

          (hijo.codigo IN ('UEP', 'UEC', 'UETCPR') AND padre.codigo = 'DEF')

          OR

          (hijo.codigo IN ('UEGAJ', 'UEPJ', 'UELC') AND padre.codigo = 'DEJ')

          OR

          (hijo.codigo IN ('DDPS', 'DPTC', 'DGHMEA') AND padre.codigo = 'SDDEPT')

          OR

          (hijo.codigo IN ('DGII', 'DGIRE') AND padre.codigo = 'SDIOP')

          OR

          (hijo.codigo IN ('DGH', 'DGSDS') AND padre.codigo = 'SDS')

          OR

          (hijo.codigo IN ('DGA', 'DCCGRH') AND padre.codigo = 'SDPMTGA')

          OR

          (hijo.codigo IN ('DDGS', 'DPS', 'DCODEPEDIS') AND padre.codigo = 'SDGS')
        )
        AND hijo.codigo IS NOT NULL
    `);
  }

  public down(): Promise<void> {
    throw new Error(
      'Seed de unidades organizacionales: no se permite revertir automáticamente los datos institucionales.',
    );
  }
}
