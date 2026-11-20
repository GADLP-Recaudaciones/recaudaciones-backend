import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedCatalogo1795400000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Función para recuperar un ID sin utilizar UUID fijos.
    const obtenerId = async (
      sql: string,
      parametros: string[],
      descripcion: string,
    ): Promise<string> => {
      const resultado: unknown = await queryRunner.query(sql, parametros);

      if (!Array.isArray(resultado)) {
        throw new Error(`Resultado inesperado al buscar ${descripcion}`);
      }

      const registros = resultado as { id: string }[];

      if (registros.length !== 1) {
        throw new Error(
          `Se esperaba exactamente un registro para ${descripcion}, encontrados: ${registros.length}`,
        );
      }

      return registros[0].id;
    };

    // 1. Recuperar usuario responsable.
    const usuarioId = await obtenerId(
      `
      SELECT id
      FROM seguridad.usuario
      WHERE username = $1
        AND estado = 'ACTIVO'
        AND _deleted_at IS NULL
      `,
      ['missael.apaza'],
      'usuario missael.apaza',
    );

    // Requisitos tributarios vigentes, consolidados en el seed del esquema catalogo.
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
    await queryRunner.query(`
      INSERT INTO catalogo.banco (
        nombre, codigo_bc, estado, _created_at, _updated_at, _deleted_at,
        _user_created, _user_update, _user_delete
      )
      SELECT datos.nombre, datos.codigo, 'ACTIVO', now(), NULL, NULL,
        usuario.id, NULL, NULL
      FROM (VALUES ('BANCO UNION', NULL::text), ('NN', NULL::text)) AS datos(nombre, codigo)
      CROSS JOIN seguridad.usuario usuario
      WHERE usuario.username = 'missael.apaza' AND usuario.estado = 'ACTIVO' AND usuario._deleted_at IS NULL
      ON CONFLICT (nombre) DO UPDATE SET estado = 'ACTIVO', _deleted_at = NULL,
        _updated_at = now(), _user_update = EXCLUDED._user_created
    `);

    for (const requisito of requisitosSeed) {
      await queryRunner.query(
        `INSERT INTO catalogo.requisito (
           codigo, nombre, descripcion, estado, _user_created
         )
         VALUES ($1, $2, $2, 'ACTIVO', $3)
         ON CONFLICT (codigo) DO UPDATE SET
           nombre = EXCLUDED.nombre,
           descripcion = EXCLUDED.descripcion,
           estado = 'ACTIVO',
           _deleted_at = NULL,
           _updated_at = now(),
           _user_update = EXCLUDED._user_created`,
        [requisito.codigo, requisito.descripcion, usuarioId],
      );
    }
    // 2. Recuperar bancos por nombre.
    const bancoUnionId = await obtenerId(
      `
      SELECT id
      FROM catalogo.banco
      WHERE UPPER(TRIM(nombre)) = 'BANCO UNION'
        AND estado = 'ACTIVO'
        AND _deleted_at IS NULL
      `,
      [],
      'BANCO UNION',
    );

    const bancoNnId = await obtenerId(
      `
      SELECT id
      FROM catalogo.banco
      WHERE UPPER(TRIM(nombre)) = 'NN'
        AND estado = 'ACTIVO'
        AND _deleted_at IS NULL
      `,
      [],
      'banco NN',
    );

    // 3. Recuperar la unidad organizacional responsable de recaudaciones.
    const unidadOrganizacionalId = await obtenerId(
      `
      SELECT id
      FROM seguridad.unidad_organizacional
      WHERE codigo = $1
        AND estado = 'ACTIVO'
        AND _deleted_at IS NULL
      `,
      ['UETCPR'],
      'unidad organizacional UETCPR',
    );

    // 4. Insertar cuentas bancarias.
    await queryRunner.query(
      `
      INSERT INTO catalogo.cuenta_bancaria (
        banco_id,
        unidad_organizacional_id,
        nro_cuenta,
        nombre_cuenta,
        tipo,
        estado,
        _created_at,
        _updated_at,
        _deleted_at,
        _user_created,
        _user_update,
        _user_delete
      )
      VALUES
        (
          $1, NULL,
          '1-4707200',
          'CUENTA BANCARIA 1',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, NULL,
          '1-4707284',
          'CUENTA BANCARIA 2',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, NULL,
          '1-4707242',
          'CUENTA BANCARIA 3',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, NULL,
          '1-4707193',
          'CUENTA BANCARIA 4',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, NULL,
          '4030003706',
          'CUENTA BANCARIA 5',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, NULL,
          '1-4707250',
          'CUENTA BANCARIA 6',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $2, NULL,
          'S/C',
          'CUENTA SIN NUMERO DE CUENTA',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, $3,
          '1-4696396',
          'CUENTA BANCARIA SEDES',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        )

      ON CONFLICT (banco_id, nro_cuenta) DO UPDATE SET
        unidad_organizacional_id = EXCLUDED.unidad_organizacional_id,
        nombre_cuenta = EXCLUDED.nombre_cuenta,
        tipo = EXCLUDED.tipo,
        estado = 'ACTIVO',
        _deleted_at = NULL,
        _updated_at = now()
      `,
      [bancoUnionId, bancoNnId, unidadOrganizacionalId, usuarioId],
    );
  }

  public down(): Promise<void> {
    throw new Error(
      'Seed de cuentas bancarias: no se permite revertir automáticamente los datos institucionales.',
    );
  }
}
