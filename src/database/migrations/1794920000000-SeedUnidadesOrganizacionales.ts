import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedUnidadesOrganizacionales1794920000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Usuario responsable de crear los registros.
    // Debe existir previamente en seguridad.usuario.

    const resultado: unknown = await queryRunner.query(
      `
  SELECT id
  FROM seguridad.usuario
  WHERE username = $1
    AND estado = 'ACTIVO'
    AND deleted_at IS NULL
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
        unidad_superior_id,
        estado,
        _created_at,
        _updated_at,
        _deleted_at,
        usuario_creador_id
      )
      VALUES
        ('DG', 'DESPACHO DEL GOBERNADOR', 'GOBERNACION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SED', 'SECRETARÍA EJECUTIVA DEPARTAMENTAL', 'SECRETARIA', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UDOT', 'UNIDAD DE DESARROLLO ORGANIZACIONAL Y TECNOLOGÍAS', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGP', 'DIRECCIÓN DE GABINETE Y PROTOCOLO', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DAG', 'DIRECCIÓN DE ADMINISTRACIÓN GENERAL', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UB', 'UNIDAD DE BIENES', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DT', 'DIRECCIÓN DE TRANSPARENCIA', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DC', 'DIRECCIÓN DE COMUNICACIÓN', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UAI', 'UNIDAD DE AUDITORIA INTERNA', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('NG', 'NOTARÍA DE GOBIERNO', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('ADC', 'AGENCIA DEPARTAMENTAL DE COOPERACIÓN', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGRH', 'DIRECCIÓN DE GESTIÓN DE RECURSOS HUMANOS', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UAP', 'UNIDAD DE ADMINISTRACIÓN DE PERSONAL', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SDDEPT', 'SECRETARÍA DEPARTAMENTAL DE DESARROLLO ECONÓMICO, PRODUCTIVO Y TURÍSTICO', 'SECRETARIA', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('USG', 'UNIDAD DE SERVICIOS GENERALES', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SP', 'SUBGOBERNADORES PROVINCIALES', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('RGEA', 'REPRESENTANTE GOBERNACIÓN EL ALTO', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DEPDD', 'DIRECCIÓN ESPECIAL DE PLANIFICACIÓN Y DESARROLLO DEPARTAMENTAL', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEPECDT', 'UNIDAD ESPECIAL DE PLANIFICACIÓN ESTRATÉGICA, CONTROL Y DESARROLLO TERRITORIAL', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEOTGL', 'UNIDAD ESPECIAL DE ORDENAMIENTO TERRITORIAL Y GESTIÓN DE LÍMITES', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DEF', 'DIRECCIÓN ESPECIAL DE FINANZAS', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEP', 'UNIDAD ESPECIAL DE PRESUPUESTOS', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEC', 'UNIDAD ESPECIAL DE CONTABILIDAD', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UETCPR', 'UNIDAD ESPECIAL DE TESORERÍA, CRÉDITO PÚBLICO Y RECAUDACIONES', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DEJ', 'DIRECCIÓN ESPECIAL JURÍDICA', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEGAJ', 'UNIDAD ESPECIAL DE GESTIÓN Y ANÁLISIS JURÍDICO', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UEPJ', 'UNIDAD ESPECIAL DE PERSONERÍAS JURÍDICAS', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UELC', 'UNIDAD ESPECIAL DE LICITACIONES Y CONTRATACIONES', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DECDPSP', 'DIRECCIÓN ESPECIAL DE COORDINACIÓN DEPARTAMENTAL, PROVINCIAL Y SEGURIDAD PÚBLICA', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DEGITD', 'DIRECCIÓN ESPECIAL DE GESTIÓN INTEGRAL DE TRANSPORTE DEPARTAMENTAL', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DDPS', 'DIRECCIÓN DE DESARROLLO PRODUCTIVO SOSTENIBLE', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DPTC', 'DIRECCIÓN DE PROMOCIÓN TURÍSTICA Y CULTURAS', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGHMEA', 'DIRECCIÓN DE GESTIÓN DE HIDROCARBUROS, MINERIA Y ENERGÍAS ALTERNATIVAS', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SDIOP', 'SECRETARÍA DEPARTAMENTAL DE INFRAESTRUCTURA Y OBRAS PÚBLICAS', 'SECRETARIA', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGIRE', 'DIRECCIÓN DE GESTIÓN INTEGRAL DE RIESGOS Y EMERGENCIAS', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGII', 'DIRECCIÓN DE GESTIÓN DE INVERSIONES E INFRAESTRUCTURA', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SDS', 'SECRETARÍA DEPARTAMENTAL DE SALUD', 'SECRETARIA', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGH', 'DIRECCIÓN DE GESTIÓN HOSPITALARIA', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGSDS', 'DIRECCIÓN DE GESTIÓN DEL SISTEMA DEPARTAMENTAL DE SALUD', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SDPMTGA', 'SECRETARÍA DEPARTAMENTAL DE PROTECCIÓN A LA MADRE TIERRA Y GESTIÓN AMBIENTAL', 'SECRETARIA', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DGA', 'DIRECCIÓN DE GESTIÓN AMBIENTAL', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DCCGRH', 'DIRECCIÓN DE CAMBIO CLIMÁTICO Y GESTIÓN DE RECURSOS HÍDRICOS', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('SDGS', 'SECRETARÍA DEPARTAMENTAL DE GESTIÓN SOCIAL', 'SECRETARIA', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DDGS', 'DIRECCIÓN DE DESARROLLO Y GESTIÓN SOCIAL', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DPS', 'DIRECCIÓN DE POLITICA SOCIAL', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('DCODEPEDIS', 'DIRECCIÓN DE CODEPEDIS', 'DIRECCION', NULL, 'ACTIVO', now(), now(), NULL, $1),

        ('UDP', 'UNIDAD DE DESARROLLO DE PERSONAL', 'UNIDAD', NULL, 'ACTIVO', now(), now(), NULL, $1)

      ON CONFLICT (codigo) DO UPDATE SET
        nombre = EXCLUDED.nombre,
        tipo = EXCLUDED.tipo,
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
