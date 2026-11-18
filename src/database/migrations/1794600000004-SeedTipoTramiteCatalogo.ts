import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Módulo: Arancel
 * Archivo: SeedTipoTramiteCatalogo1794600000004
 * Descripción:
 * Carga inicial del catálogo de tipos de trámite del módulo de aranceles.
 *
 * Los UUID se generan con gen_random_uuid() para poder ser referenciados
 * desde arancel_general / arancel_detalle en seeders posteriores
 * (a través de la columna `codigo` como clave natural).
 *
 * `dependencia_ejecutora_id` y `descripcion` quedan NULL porque son opcionales
 * y aún no se cuenta con la información de dependencias.
 *
 * Desarrollado por: Missael Apaza - Fecha: 17/11/2026
 */
export class SeedTipoTramiteCatalogo1794600000004 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const resultado: unknown = await queryRunner.query(
      `
      SELECT id
      FROM seguridad.usuario
      WHERE username = $1
        AND estado = 'ACTIVO'
        AND deleted_at IS NULL
      `,
      ['alvaro.choque'],
    );

    if (!Array.isArray(resultado)) {
      throw new Error('Resultado inesperado al buscar el usuario semilla');
    }

    const usuarios = resultado as { id: string }[];
    if (usuarios.length !== 1) {
      throw new Error(
        'No se encontró exactamente un usuario activo y no eliminado con username alvaro.choque',
      );
    }

    await queryRunner.query(
      `
      INSERT INTO arancel.tipo_tramite_catalogo (
        id,
        codigo,
        nombre,
        descripcion,
        tipo_vut,
        dependencia_ejecutora_id,
        requiere_hoja_ruta,
        requiere_derivacion,
        estado,
        _created_at,
        _updated_at,
        _deleted_at,
        _user_created,
        _user_update,
        _user_delete
      )
      SELECT
        gen_random_uuid(),
        seed.codigo,
        seed.nombre,
        seed.descripcion,
        seed.tipo_vut,
        NULL,                       -- dependencia_ejecutora_id (opcional)
        seed.requiere_hoja_ruta,
        seed.requiere_derivacion,
        'ACTIVO',
        now(),
        NULL,
        NULL,
        $1,
        NULL,
        NULL
      FROM (
        VALUES
          -- codigo                 nombre                                              descripcion                                                          tipo_vut          requiere_hoja_ruta  requiere_derivacion
          ('PERSONERIA_JURIDICA',   'Personería Jurídica',                              'Registro y modificación de personalidad jurídica de asociaciones, fundaciones y ONG.', 'PJ',   true,  true),
          ('NOTARIA',               'Notaría de Gobierno',                              'Protocolizaciones, poderes, legalizaciones y actos notariales.',                       'NOT',  true,  true),
          ('TURISMO',               'Turismo',                                          'Registro y autorización de empresas y guías de turismo.',                              'TUR',  true,  true),
          ('ESTADIO',               'Estadio Hernando Siles y predios deportivos',      'Alquiler de espacios, eventos deportivos y publicidad en predios deportivos.',         'EST',  true,  false),
          ('LEGALIZACIONES',        'Legalizaciones y Certificaciones',                  'Legalización de fotocopias, certificados de trabajo y documentos varios.',              'LEG',  true,  false),
          ('SALUD',                 'Salud',                                            'Atención médica, estudios, terapias y servicios del sistema departamental de salud.',  'SAL',  true,  true),
          ('TRANSPORTE',            'Transporte',                                       'Tarjetas de operación, regulación y fiscalización del transporte departamental.',       'TRA',  true,  true),
          ('AGROPECUARIO',          'Agropecuario',                                     'Maquinaria agrícola, certificaciones zoosanitarias y fitosanitarias.',                  'AGR',  true,  true),
          ('MEDIO_AMBIENTE',        'Medio Ambiente',                                   'Licencias ambientales, evaluaciones de impacto y certificaciones.',                     'MAB',  true,  true),
          ('PUBLICACIONES',         'Publicaciones',                                    'Publicaciones en la Gaceta Departamental.',                                             'PUB',  true,  false),
          ('DEVOLUCIONES',          'Devoluciones y Reversiones',                        'Devolución y reversión de montos pagados en trámites anteriores.',                      'DEV',  true,  true),
          ('OTROS',                 'Otros conceptos',                                  'Conceptos varios no clasificados en las categorías anteriores.',                        'OTR',  false, false)
      ) AS seed(
        codigo,
        nombre,
        descripcion,
        tipo_vut,
        requiere_hoja_ruta,
        requiere_derivacion
      )
      ON CONFLICT (codigo) DO UPDATE SET
        nombre = EXCLUDED.nombre,
        descripcion = EXCLUDED.descripcion,
        tipo_vut = EXCLUDED.tipo_vut,
        requiere_hoja_ruta = EXCLUDED.requiere_hoja_ruta,
        requiere_derivacion = EXCLUDED.requiere_derivacion,
        estado = 'ACTIVO',
        _deleted_at = NULL,
        _updated_at = now(),
        _user_update = EXCLUDED._user_created;
    `,
      [usuarios[0].id],
    );
  }

  public down(): Promise<void> {
    throw new Error(
      'SeedTipoTramiteCatalogo no se revierte automáticamente; los tipos de trámite pueden estar referenciados por arancel_general o arancel_detalle.',
    );
  }
}
