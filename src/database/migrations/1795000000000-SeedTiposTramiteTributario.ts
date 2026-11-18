import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migración: SeedRequisitosTributarios
 *
 * Registra:
 * - Los tipos tributarios requeridos por los trámites sucesorios y de transferencia.
 * - Los subtipos USUCAPIÓN, CESIÓN DE ÁREA y OTROS PROCESOS.
 * - Los requisitos únicos en catalogo.requisito.
 * - Las asociaciones en tributaria.requisito_tributario.
 *
 * Es idempotente: utiliza ON CONFLICT para evitar duplicados.
 */
export class SeedRequisitosTributarios1795100000000 implements MigrationInterface {
  name = 'SeedRequisitosTributarios1795100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ---------------------------------------------------------------
    // 0) Obtener usuario activo
    // ---------------------------------------------------------------
    const usuariosResultado: unknown = await queryRunner.query(`
      SELECT id
      FROM seguridad.usuario
      WHERE estado = 'ACTIVO'
        AND deleted_at IS NULL
      ORDER BY created_at ASC
      LIMIT 1
    `);

    if (!Array.isArray(usuariosResultado) || usuariosResultado.length === 0) {
      throw new Error('No existe ningún usuario ACTIVO en seguridad.usuario.');
    }

    const userId = (usuariosResultado as { id: string }[])[0].id;

    // ---------------------------------------------------------------
    // 1) Crear o reactivar los tipos requeridos por este seed
    // ---------------------------------------------------------------
    const tiposSeed = [
      ['ACEPTACION_HERENCIA', 'ACEPTACIÓN DE HERENCIA'],
      ['DECLARATORIA_HEREDEROS', 'DECLARATORIA DE HEREDEROS'],
      ['TESTAMENTO', 'TESTAMENTO'],
      ['ANTICIPO_LEGITIMA', 'ANTICIPO DE LEGÍTIMA'],
      ['USUCAPION', 'USUCAPIÓN'],
      ['CESION_AREA', 'CESIÓN DE ÁREA'],
      ['DIVISION_PARTICION', 'DIVISIÓN Y PARTICIÓN'],
      ['OTROS_PROCESOS', 'OTROS PROCESOS'],
    ];

    for (const [codigo, nombre] of tiposSeed) {
      await queryRunner.query(
        `
          INSERT INTO tributaria.tipo_tramite_tributario
            (
              codigo,
              nombre,
              grupo,
              ocurrencia,
              descripcion,
              estado,
              _created_at,
              _updated_at,
              _deleted_at,
              _user_created,
              _user_update,
              _user_delete
            )
          VALUES ($1, $2, NULL, NULL, NULL, 'ACTIVO', now(), now(), NULL, $3, NULL, NULL)
          ON CONFLICT (codigo) DO UPDATE SET
            nombre = EXCLUDED.nombre,
            estado = 'ACTIVO',
            _deleted_at = NULL,
            _updated_at = now(),
            _user_update = EXCLUDED._user_created
        `,
        [codigo, nombre, userId],
      );
    }

    // ---------------------------------------------------------------
    // 2) Recuperar tipos de trámite
    // ---------------------------------------------------------------
    const tiposResultado: unknown = await queryRunner.query(`
      SELECT id, codigo
      FROM tributaria.tipo_tramite_tributario
      WHERE codigo IN (
        'ACEPTACION_HERENCIA',
        'DECLARATORIA_HEREDEROS',
        'TESTAMENTO',
        'ANTICIPO_LEGITIMA',
        'USUCAPION',
        'CESION_AREA',
        'DIVISION_PARTICION',
        'OTROS_PROCESOS'
      )
        AND estado = 'ACTIVO'
        AND _deleted_at IS NULL
    `);

    if (!Array.isArray(tiposResultado)) {
      throw new Error('No se pudieron recuperar los tipos de trámite.');
    }

    const tipos = tiposResultado as { id: string; codigo: string }[];
    const tipoMap = new Map(tipos.map((tipo) => [tipo.codigo, tipo.id]));

    // ---------------------------------------------------------------
    // 3) Crear los subtipos requeridos por las asociaciones
    // ---------------------------------------------------------------
    const subtiposSeed = [
      {
        tipoCodigo: 'ACEPTACION_HERENCIA',
        codigo: 'HERMANOS',
        nombre: 'HERMANOS',
      },
      {
        tipoCodigo: 'ACEPTACION_HERENCIA',
        codigo: 'ASCENDIENTES_DESCENDIENTES',
        nombre: 'ASCENDIENTES Y DESCENDIENTES',
      },
      {
        tipoCodigo: 'ACEPTACION_HERENCIA',
        codigo: 'COLATERALES',
        nombre: 'COLATERALES',
      },
      {
        tipoCodigo: 'ACEPTACION_HERENCIA',
        codigo: 'CONYUGUES',
        nombre: 'CÓNYUGES',
      },
      {
        tipoCodigo: 'DECLARATORIA_HEREDEROS',
        codigo: 'HERMANOS',
        nombre: 'HERMANOS',
      },
      {
        tipoCodigo: 'DECLARATORIA_HEREDEROS',
        codigo: 'ASCENDIENTES_DESCENDIENTES',
        nombre: 'ASCENDIENTES Y DESCENDIENTES',
      },
      {
        tipoCodigo: 'DECLARATORIA_HEREDEROS',
        codigo: 'COLATERALES',
        nombre: 'COLATERALES',
      },
      {
        tipoCodigo: 'DECLARATORIA_HEREDEROS',
        codigo: 'CONYUGUES',
        nombre: 'CÓNYUGES',
      },
      {
        tipoCodigo: 'TESTAMENTO',
        codigo: 'HERMANOS',
        nombre: 'HERMANOS',
      },
      {
        tipoCodigo: 'TESTAMENTO',
        codigo: 'ASCENDIENTES_DESCENDIENTES',
        nombre: 'ASCENDIENTES Y DESCENDIENTES',
      },
      {
        tipoCodigo: 'TESTAMENTO',
        codigo: 'COLATERALES',
        nombre: 'COLATERALES',
      },
      {
        tipoCodigo: 'TESTAMENTO',
        codigo: 'CONYUGUES',
        nombre: 'CÓNYUGES',
      },
      {
        tipoCodigo: 'ANTICIPO_LEGITIMA',
        codigo: 'ASCENDIENTES_DESCENDIENTES',
        nombre: 'ASCENDIENTES Y DESCENDIENTES',
      },
      {
        tipoCodigo: 'USUCAPION',
        codigo: 'USUCAPION',
        nombre: 'USUCAPIÓN',
      },
      {
        tipoCodigo: 'CESION_AREA',
        codigo: 'CESION_AREA',
        nombre: 'CESIÓN DE ÁREA',
      },
      {
        tipoCodigo: 'OTROS_PROCESOS',
        codigo: 'OTROS_PROCESOS',
        nombre: 'OTROS PROCESOS',
      },
      {
        tipoCodigo: 'DIVISION_PARTICION',
        codigo: 'EX_CONYUGUES',
        nombre: 'EX CÓNYUGES',
      },
    ];

    for (const subtipo of subtiposSeed) {
      const tipoId = tipoMap.get(subtipo.tipoCodigo);

      if (!tipoId) {
        throw new Error(
          `No se encontró el tipo de trámite ${subtipo.tipoCodigo}.`,
        );
      }

      await queryRunner.query(
        `
          INSERT INTO tributaria.subtipo_tramite
            (tipo_tramite_id, codigo, nombre, estado, _user_created)
          VALUES ($1, $2, $3, 'ACTIVO', $4)
          ON CONFLICT (tipo_tramite_id, codigo) DO UPDATE SET
            nombre = EXCLUDED.nombre,
            estado = 'ACTIVO',
            _deleted_at = NULL,
            _updated_at = now(),
            _user_update = EXCLUDED._user_created
        `,
        [tipoId, subtipo.codigo, subtipo.nombre, userId],
      );
    }

    // ---------------------------------------------------------------
    // 4) Recuperar todos los subtipos que recibirán requisitos
    // ---------------------------------------------------------------
    const subtiposResultado: unknown = await queryRunner.query(`
      SELECT subtipo.id, subtipo.codigo, tipo.codigo AS tipo_codigo
      FROM tributaria.subtipo_tramite subtipo
      INNER JOIN tributaria.tipo_tramite_tributario tipo
        ON tipo.id = subtipo.tipo_tramite_id
      WHERE tipo.codigo IN (
        'ACEPTACION_HERENCIA',
        'DECLARATORIA_HEREDEROS',
        'TESTAMENTO',
        'ANTICIPO_LEGITIMA',
        'USUCAPION',
        'CESION_AREA',
        'DIVISION_PARTICION',
        'OTROS_PROCESOS'
      )
        AND subtipo.estado = 'ACTIVO'
        AND subtipo._deleted_at IS NULL
        AND tipo.estado = 'ACTIVO'
        AND tipo._deleted_at IS NULL
    `);

    if (!Array.isArray(subtiposResultado)) {
      throw new Error('No se pudieron recuperar los subtipos.');
    }

    const subtipos = subtiposResultado as {
      id: string;
      codigo: string;
      tipo_codigo: string;
    }[];

    const subtipoMap = new Map(
      subtipos.map((subtipo) => [
        `${subtipo.tipo_codigo}:${subtipo.codigo}`,
        subtipo.id,
      ]),
    );

    // ---------------------------------------------------------------
    // 5) Catálogo de requisitos únicos
    // ---------------------------------------------------------------
    const requisitosSeed = [
      {
        codigo: 'ACEPTACION_HERENCIA_O_DECLARATORIA',
        descripcion:
          'ACEPTACIÓN DE HERENCIA (VÍA NOTARIAL) O DECLARATORIA DE HEREDEROS (VÍA JUDICIAL)',
      },
      {
        codigo: 'CI_BENEFICIARIOS',
        descripcion: 'C.I. DE LOS BENEFICIARIOS',
      },
      {
        codigo: 'BOLETA_IMPBI_GESTION_ANTERIOR',
        descripcion:
          'BOLETA DE PAGO DE IMPUESTOS MUNICIPAL IMPBI - GESTIÓN ANTERIOR AL HECHO GENERADOR',
      },
      {
        codigo: 'FOLIO_TARJETA_TESTIMONIO_DDRR',
        descripcion:
          'FOLIO REAL O TARJETA DE PROPIEDAD O TESTIMONIO VISADO POR DD.RR. (SI CORRESPONDE)',
      },
      {
        codigo: 'CERTIFICADO_DESCENDENCIA_MATRIMONIO',
        descripcion:
          'CERTIFICADO DE DESCENDENCIA Y MATRIMONIO (CASOS DONDE NO ESTÉ REDACTADO EN TESTIMONIO DE ACEPTACIÓN DE HERENCIA)',
      },
      {
        codigo: 'MINUTA_ANTICIPO_LEGITIMA',
        descripcion: 'MINUTA DE ANTICIPO DE LEGÍTIMA',
      },
      {
        codigo: 'RECONOCIMIENTO_FIRMAS_RUBRICAS',
        descripcion: 'RECONOCIMIENTO DE FIRMAS Y RÚBRICAS ANTE NOTARIO',
      },
      {
        codigo: 'CI_CEDENTES_BENEFICIARIOS',
        descripcion: 'C.I. DE CEDENTES Y BENEFICIARIOS',
      },
      {
        codigo: 'FOLIO_TARJETA_INFORMACION_RAPIDA',
        descripcion:
          'FOLIO REAL O TARJETA DE PROPIEDAD O INFORMACIÓN RÁPIDA (SI CORRESPONDE)',
      },
      {
        codigo: 'CERTIFICADO_RUTA',
        descripcion: 'CERTIFICADO RUTA (SI CORRESPONDE)',
      },
      {
        codigo: 'SENTENCIA',
        descripcion: 'SENTENCIA',
      },
      {
        codigo: 'AUTO_EJECUTORIA',
        descripcion: 'AUTO DE EJECUTORIA',
      },
      {
        codigo: 'NOTIFICACION_AUTO_EJECUTORIA_APELACION',
        descripcion:
          'NOTIFICACIÓN DE AUTO DE EJECUTORIA / APELACIÓN (AUTO DE VISTA O AUTO SUPREMO)',
      },
      {
        codigo: 'BOLETA_IMPBI_ANTERIOR_AUTO_EJECUTORIA',
        descripcion:
          'BOLETA DE PAGO DE IMPUESTOS MUNICIPAL IMPBI - GESTIÓN ANTERIOR AL AUTO DE EJECUTORIA',
      },
      {
        codigo: 'INSPECCION_OCULAR',
        descripcion: 'INSPECCIÓN OCULAR',
      },
      {
        codigo: 'MINUTA_CESION_AREAS',
        descripcion: 'MINUTA DE CESIÓN DE ÁREAS',
      },
      {
        codigo: 'CI_BENEFICIARIOS_CEDENTE',
        descripcion: 'C.I. DE LOS BENEFICIARIOS Y DEL CEDENTE',
      },
      {
        codigo: 'BOLETA_IMPBI_ANTERIOR_HECHO_GENERADOR',
        descripcion:
          'BOLETA DE PAGO DEL IMPUESTO MUNICIPAL IMPBI - GESTIÓN ANTERIOR AL HECHO GENERADOR',
      },
      {
        codigo: 'FOLIO_TARJETA_INFO_TESTIMONIO_DDRR',
        descripcion:
          'FOLIO REAL O TARJETA DE PROPIEDAD O INFORMACIÓN RÁPIDA O TESTIMONIO VISADO POR DD.RR. (SI CORRESPONDE)',
      },
      {
        codigo: 'ACTA_POSESION_AUTORIDAD',
        descripcion:
          'ACTA DE POSESIÓN DE LA AUTORIDAD EN EJERCICIO (ALCALDE, OTROS)',
      },
      {
        codigo: 'RESOLUCION_TECNICO_ADMINISTRATIVA_CONCEJO',
        descripcion: 'RESOLUCIÓN TÉCNICO ADMINISTRATIVA DEL CONCEJO',
      },
      {
        codigo: 'PODER_REPRESENTANTE_LEGAL',
        descripcion: 'PODER DEL REPRESENTANTE LEGAL',
      },
      {
        codigo: 'NIT_ALCALDIA_INSTITUCION_BENEFICIARIA',
        descripcion:
          'N.I.T. DE LA ALCALDÍA O INSTITUCIÓN BENEFICIARIA (SI CORRESPONDE)',
      },
      {
        codigo: 'OTROS_DOCUMENTOS_LIQUIDACION',
        descripcion:
          'OTROS DOCUMENTOS QUE SEAN PERTINENTES PARA LA LIQUIDACIÓN DEL IMPUESTO',
      },
      {
        codigo: 'SENTENCIA_DIVORCIO_EJECUTORIADA',
        descripcion: 'SENTENCIA DE DIVORCIO EJECUTORIADA',
      },
      {
        codigo: 'ACUERDO_TRANSACCIONAL_HOMOLOGADO',
        descripcion: 'ACUERDO TRANSACCIONAL HOMOLOGADO EN GRADO DE SENTENCIA',
      },
      {
        codigo: 'BOLETA_IMPBI_ANTERIOR_HECHO_GENERADOR_BIEN',
        descripcion:
          'BOLETA DE PAGO DE IMPUESTO DE LA GESTIÓN ANTERIOR AL HECHO GENERADOR DEL BIEN INMUEBLE (O VEHÍCULO SI CORRESPONDE FORM. 02)',
      },
      {
        codigo: 'FOLIO_TARJETA_RUAT',
        descripcion:
          'FOLIO REAL Y/O TARJETA DE PROPIEDAD (O RUAT EN CASO DE VEHÍCULOS FORM. 02)',
      },
      {
        codigo: 'FOTOCOPIA_CI_BENEFICIARIOS',
        descripcion: 'FOTOCOPIA DE C.I. DE LOS BENEFICIARIOS',
      },
      {
        codigo: 'ACEPTACION_HERENCIA_O_DECLARATORIA',
        descripcion:
          'ACEPTACIÓN DE HERENCIA (VÍA NOTARIAL) O DECLARATORIA DE HEREDEROS',
      },
      {
        codigo: 'CERTIFICADO_ALODIAL_BALANCE_ESTADO_RESULTADOS',
        descripcion:
          'CERTIFICADO ALODIAL (ACCIÓN TELEFÓNICA), BALANCE DE APERTURA O ESTADO DE RESULTADOS',
      },
      {
        codigo: 'CERTIFICADO_DESCENDENCIA_O_MATRIMONIO',
        descripcion: 'CERTIFICADO DE DESCENDENCIA O MATRIMONIO',
      },
      {
        codigo: 'MINUTA_MINISTRO_OBRAS_PUBLICAS',
        descripcion: 'MINUTA EXTENDIDA POR EL MINISTRO DE OBRAS PÚBLICAS',
      },
      {
        codigo: 'PODER_REPRESENTACION',
        descripcion: 'PODER DE REPRESENTACIÓN',
      },
      {
        codigo: 'DESIGNACION_MINISTRO_DECRETO',
        descripcion: 'DESIGNACIÓN DEL MINISTRO (DECRETO)',
      },
      {
        codigo: 'CI_BENEFICIARIOS_FOLIO_REAL_ACTUALIZADO',
        descripcion:
          'FOTOCOPIA DE C.I. DE LOS BENEFICIARIOS Y FOLIO REAL (ACTUALIZADO)',
      },
      {
        codigo: 'BOLETA_IMPBI_ANTERIOR_HECHO_GENERADOR_OTROS',
        descripcion:
          'BOLETA DE PAGO DE IMPUESTO MUNICIPAL IMPBI - GESTIÓN ANTERIOR AL HECHO GENERADOR',
      },
      {
        codigo: 'RESOLUCION_357_385',
        descripcion: 'RESOLUCIÓN N.º 357 Y 385',
      },
      {
        codigo: 'RUAT_VEHICULO',
        descripcion: 'RUAT DEL VEHÍCULO',
      },
      {
        codigo: 'BOLETA_IMPUESTO_VEHICULO_GESTION_ANTERIOR',
        descripcion:
          'BOLETA DE PAGO DE IMPUESTO DE LA GESTIÓN ANTERIOR AL HECHO GENERADOR DEL VEHÍCULO',
      },
      {
        codigo: 'NIT_CEDENTE',
        descripcion: 'N.I.T. DEL CEDENTE',
      },
      {
        codigo: 'NIT_BENEFICIARIOS',
        descripcion: 'N.I.T. DE O LOS BENEFICIARIOS',
      },
    ];

    for (const requisito of requisitosSeed) {
      await queryRunner.query(
        `
          INSERT INTO catalogo.requisito
            (codigo, descripcion, estado, _user_created)
          VALUES ($1, $2, 'ACTIVO', $3)
          ON CONFLICT (codigo) DO UPDATE SET
            descripcion = EXCLUDED.descripcion,
            estado = 'ACTIVO',
            _deleted_at = NULL,
            _updated_at = now(),
            _user_update = EXCLUDED._user_created
        `,
        [requisito.codigo, requisito.descripcion, userId],
      );
    }

    // Recuperar IDs de los requisitos del catálogo.
    const requisitosResultado: unknown = await queryRunner.query(
      `
      SELECT id, codigo
      FROM catalogo.requisito
      WHERE codigo IN (${requisitosSeed.map((_, i) => `$${i + 1}`).join(', ')})
        AND estado = 'ACTIVO'
        AND _deleted_at IS NULL
    `,
      requisitosSeed.map((requisito) => requisito.codigo),
    );

    if (!Array.isArray(requisitosResultado)) {
      throw new Error('No se pudieron recuperar los requisitos del catálogo.');
    }

    const requisitos = requisitosResultado as { id: string; codigo: string }[];
    const requisitoMap = new Map(
      requisitos.map((requisito) => [requisito.codigo, requisito.id]),
    );

    // ---------------------------------------------------------------
    // 6) Asociaciones subtipo-requisito
    // ---------------------------------------------------------------
    const asociaciones: Array<{
      tipoCodigo: string;
      subtipoCodigo: string;
      requisitoCodigo: string;
    }> = [];

    const requisitosSucesorios = [
      'ACEPTACION_HERENCIA_O_DECLARATORIA',
      'CI_BENEFICIARIOS',
      'BOLETA_IMPBI_GESTION_ANTERIOR',
      'FOLIO_TARJETA_TESTIMONIO_DDRR',
      'CERTIFICADO_DESCENDENCIA_MATRIMONIO',
    ];

    const tiposSucesorios = [
      'ACEPTACION_HERENCIA',
      'DECLARATORIA_HEREDEROS',
      'TESTAMENTO',
    ];

    const subtiposSucesorios = [
      'HERMANOS',
      'ASCENDIENTES_DESCENDIENTES',
      'COLATERALES',
      'CONYUGUES',
    ];

    for (const tipoCodigo of tiposSucesorios) {
      for (const subtipoCodigo of subtiposSucesorios) {
        for (const requisitoCodigo of requisitosSucesorios) {
          asociaciones.push({
            tipoCodigo,
            subtipoCodigo,
            requisitoCodigo,
          });
        }
      }
    }

    const agregar = (
      tipoCodigo: string,
      subtipoCodigo: string,
      codigos: string[],
    ): void => {
      for (const requisitoCodigo of codigos) {
        asociaciones.push({ tipoCodigo, subtipoCodigo, requisitoCodigo });
      }
    };

    agregar('ANTICIPO_LEGITIMA', 'ASCENDIENTES_DESCENDIENTES', [
      'MINUTA_ANTICIPO_LEGITIMA',
      'RECONOCIMIENTO_FIRMAS_RUBRICAS',
      'CI_CEDENTES_BENEFICIARIOS',
      'BOLETA_IMPBI_GESTION_ANTERIOR',
      'FOLIO_TARJETA_INFORMACION_RAPIDA',
      'CERTIFICADO_RUTA',
    ]);

    agregar('USUCAPION', 'USUCAPION', [
      'SENTENCIA',
      'AUTO_EJECUTORIA',
      'NOTIFICACION_AUTO_EJECUTORIA_APELACION',
      'BOLETA_IMPBI_ANTERIOR_AUTO_EJECUTORIA',
      'CI_BENEFICIARIOS',
      'INSPECCION_OCULAR',
    ]);

    agregar('CESION_AREA', 'CESION_AREA', [
      'MINUTA_CESION_AREAS',
      'CI_BENEFICIARIOS_CEDENTE',
      'BOLETA_IMPBI_ANTERIOR_HECHO_GENERADOR',
      'FOLIO_TARJETA_INFO_TESTIMONIO_DDRR',
      'ACTA_POSESION_AUTORIDAD',
      'RESOLUCION_TECNICO_ADMINISTRATIVA_CONCEJO',
      'PODER_REPRESENTANTE_LEGAL',
      'NIT_ALCALDIA_INSTITUCION_BENEFICIARIA',
      'OTROS_DOCUMENTOS_LIQUIDACION',
    ]);

    agregar('DIVISION_PARTICION', 'EX_CONYUGUES', [
      'SENTENCIA_DIVORCIO_EJECUTORIADA',
      'ACUERDO_TRANSACCIONAL_HOMOLOGADO',
      'BOLETA_IMPBI_ANTERIOR_HECHO_GENERADOR_BIEN',
      'FOLIO_TARJETA_RUAT',
      'FOTOCOPIA_CI_BENEFICIARIOS',
    ]);

    // OTROS PROCESOS: un único subtipo, con los tres grupos de documentos
    // concatenados en el orden en que aparecen en la fuente.
    agregar('OTROS_PROCESOS', 'OTROS_PROCESOS', [
      // Impuesto sucesorio por acciones telefónicas y/o cuotas de capital
      'ACEPTACION_HERENCIA_O_DECLARATORIA',
      'CI_BENEFICIARIOS',
      'CERTIFICADO_ALODIAL_BALANCE_ESTADO_RESULTADOS',
      'CERTIFICADO_DESCENDENCIA_O_MATRIMONIO',

      // Caso FONVIS
      'MINUTA_MINISTRO_OBRAS_PUBLICAS',
      'PODER_REPRESENTACION',
      'DESIGNACION_MINISTRO_DECRETO',
      'CI_BENEFICIARIOS_FOLIO_REAL_ACTUALIZADO',
      'BOLETA_IMPBI_ANTERIOR_HECHO_GENERADOR_OTROS',
      'RESOLUCION_357_385',

      // Donaciones vehículos FORM. 02
      'RUAT_VEHICULO',
      'BOLETA_IMPUESTO_VEHICULO_GESTION_ANTERIOR',
      'PODER_REPRESENTANTE_LEGAL',
      'NIT_CEDENTE',
      'NIT_BENEFICIARIOS',
      'DESIGNACION_MINISTRO_DECRETO',
      'OTROS_DOCUMENTOS_LIQUIDACION',
    ]);

    // ---------------------------------------------------------------
    // 7) Insertar asociaciones
    // ---------------------------------------------------------------
    for (const [index, asociacion] of asociaciones.entries()) {
      const subtipoId = subtipoMap.get(
        `${asociacion.tipoCodigo}:${asociacion.subtipoCodigo}`,
      );
      const requisitoId = requisitoMap.get(asociacion.requisitoCodigo);

      if (!subtipoId) {
        throw new Error(
          `No se encontró el subtipo ${asociacion.subtipoCodigo} ` +
            `del trámite ${asociacion.tipoCodigo}.`,
        );
      }

      if (!requisitoId) {
        throw new Error(
          `No se encontró el requisito ${asociacion.requisitoCodigo}.`,
        );
      }

      await queryRunner.query(
        `
          INSERT INTO tributaria.requisito_tributario
            (
              subtipo_tramite_id,
              requisito_id,
              obligatorio,
              orden,
              estado,
              _user_created
            )
          VALUES ($1, $2, TRUE, $3, 'ACTIVO', $4)
          ON CONFLICT (subtipo_tramite_id, requisito_id) DO UPDATE SET
            obligatorio = EXCLUDED.obligatorio,
            orden = EXCLUDED.orden,
            estado = 'ACTIVO',
            _deleted_at = NULL,
            _updated_at = now(),
            _user_update = EXCLUDED._user_created
        `,
        [
          subtipoId,
          requisitoId,
          // El orden se reinicia por subtipo.
          asociaciones
            .slice(0, index)
            .filter(
              (item) =>
                item.tipoCodigo === asociacion.tipoCodigo &&
                item.subtipoCodigo === asociacion.subtipoCodigo,
            ).length + 1,
          userId,
        ],
      );
    }

    console.log(
      `[SeedRequisitosTributarios] ${requisitosSeed.length} requisitos de catálogo procesados.`,
    );
    console.log(
      `[SeedRequisitosTributarios] ${asociaciones.length} asociaciones procesadas.`,
    );
  }

  public down(): Promise<void> {
    throw new Error(
      'SeedRequisitosTributarios contiene datos que pueden estar en uso; no se revierte automáticamente.',
    );
  }
}
