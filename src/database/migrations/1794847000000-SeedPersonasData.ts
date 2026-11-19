import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migración: SeedPersonasData
 * Archivo: src/database/migrations/1794847000000-SeedPersonasData.ts
 *
 * Objetivo:
 *   1. Sembrar 15 personas naturales y 15 personas jurídicas
 *      con datos realistas (Bolivia - La Paz).
 *   2. Crear los módulos PERSONAS_NATURALES y PERSONAS_JURIDICAS.
 *   3. Crear permisos (VER, CREAR, EDITAR, ESTADO, ELIMINAR) por módulo.
 *   4. Asignar dichos permisos al rol ADMINISTRADOR.
 *
 * Idempotente: usa ON CONFLICT ... DO UPDATE / DO NOTHING.
 * No se revierte automáticamente (igual que SeedSecurityData).
 */
export class SeedPersonasData1794847000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // -----------------------------------------------------------------
    // 0) Actor: usuario que firma las inserciones (admin)
    // -----------------------------------------------------------------
    const actorRows: Array<{ id: string }> = await queryRunner.query(`
      SELECT id FROM seguridad.usuario
      WHERE username = 'alvaro.choque' AND deleted_at IS NULL
      LIMIT 1
    `);
    if (!actorRows.length) {
      throw new Error(
        'No existe el usuario alvaro.choque. Ejecuta primero SeedSecurityData.',
      );
    }
    const actorId = actorRows[0].id;

    // -----------------------------------------------------------------
    // 1) Módulos PERSONAS_NATURALES y PERSONAS_JURIDICAS
    // -----------------------------------------------------------------
    await queryRunner.query(
      `
      INSERT INTO seguridad.modulo (
        nombre, codigo, descripcion, ruta, estado,
        created_at, updated_at, deleted_at, _user_created
      )
      SELECT seed.nombre, seed.codigo, seed.descripcion, seed.ruta,
             'ACTIVO', now(), now(), NULL, $1
      FROM (
        VALUES
          ('Personas Naturales', 'PERSONAS_NATURALES',
           'Administración de personas naturales (ciudadanos).',
           '/catalogo/personas-naturales'),
          ('Personas Jurídicas', 'PERSONAS_JURIDICAS',
           'Administración de personas jurídicas (empresas).',
           '/catalogo/personas-juridicas')
      ) AS seed(nombre, codigo, descripcion, ruta)
      ON CONFLICT (codigo) DO UPDATE SET
        nombre       = EXCLUDED.nombre,
        descripcion  = EXCLUDED.descripcion,
        ruta         = EXCLUDED.ruta,
        estado       = 'ACTIVO',
        deleted_at   = NULL,
        updated_at   = now(),
        _user_update = EXCLUDED._user_created
      `,
      [actorId],
    );

    // -----------------------------------------------------------------
    // 2) Permisos por módulo
    // -----------------------------------------------------------------
    await queryRunner.query(
      `
      INSERT INTO seguridad.permiso (
        codigo, descripcion, estado,
        created_at, updated_at, deleted_at, _user_created
      )
      SELECT seed.codigo, seed.descripcion, 'ACTIVO',
             now(), now(), NULL, $1
      FROM (
        VALUES
          ('PERSONA_NATURAL_VER',     'Consultar personas naturales.'),
          ('PERSONA_NATURAL_CREAR',   'Registrar personas naturales.'),
          ('PERSONA_NATURAL_EDITAR',  'Editar personas naturales.'),
          ('PERSONA_NATURAL_ESTADO',  'Activar o desactivar personas naturales.'),
          ('PERSONA_NATURAL_ELIMINAR','Eliminar personas naturales.'),
          ('PERSONA_JURIDICA_VER',     'Consultar personas jurídicas.'),
          ('PERSONA_JURIDICA_CREAR',   'Registrar personas jurídicas.'),
          ('PERSONA_JURIDICA_EDITAR',  'Editar personas jurídicas.'),
          ('PERSONA_JURIDICA_ESTADO',  'Activar o desactivar personas jurídicas.'),
          ('PERSONA_JURIDICA_ELIMINAR','Eliminar personas jurídicas.')
      ) AS seed(codigo, descripcion)
      ON CONFLICT (codigo) DO UPDATE SET
        descripcion  = EXCLUDED.descripcion,
        estado       = 'ACTIVO',
        deleted_at   = NULL,
        updated_at   = now(),
        _user_update = EXCLUDED._user_created
      `,
      [actorId],
    );

    // -----------------------------------------------------------------
    // 3) Asignar permisos al rol ADMINISTRADOR
    // -----------------------------------------------------------------
    await queryRunner.query(
      `
      INSERT INTO seguridad.rol_modulo_permiso (
        rol_id, modulo_id, permiso_id, estado,
        created_at, updated_at, deleted_at, user_created
      )
      SELECT r.id, m.id, p.id, 'ACTIVO', now(), now(), NULL, $1
      FROM seguridad.rol r
      JOIN seguridad.modulo m
        ON m.codigo IN ('PERSONAS_NATURALES', 'PERSONAS_JURIDICAS')
       AND m.deleted_at IS NULL
      JOIN seguridad.permiso p
        ON p.deleted_at IS NULL
       AND (
         (m.codigo = 'PERSONAS_NATURALES'  AND left(p.codigo, 16) = 'PERSONA_NATURAL_')
         OR
         (m.codigo = 'PERSONAS_JURIDICAS'  AND left(p.codigo, 16) = 'PERSONA_JURIDICA_')
       )
      WHERE r.codigo = 'ADMINISTRADOR'
        AND r._deleted_at IS NULL
      ON CONFLICT (rol_id, modulo_id, permiso_id) DO UPDATE SET
        estado      = 'ACTIVO',
        deleted_at  = NULL,
        updated_at  = now(),
        user_update = EXCLUDED.user_created
      `,
      [actorId],
    );

    // -----------------------------------------------------------------
    // 4) 15 Personas Naturales (datos realistas - Bolivia)
    // -----------------------------------------------------------------
    await queryRunner.query(
      `
      INSERT INTO catalogo.persona_natural (
        tipo_documento, numero_documento, complemento, expedido,
        nombres, apellido_paterno, apellido_materno, apellido_casada,
        domicilio, telefono, email, fecha_nacimiento,
        estado_civil, estado, _user_created
      )
      SELECT seed.tipo_documento, seed.numero_documento, seed.complemento, seed.expedido,
             seed.nombres, seed.apellido_paterno, seed.apellido_materno, seed.apellido_casada,
             seed.domicilio, seed.telefono, seed.email, seed.fecha_nacimiento,
             seed.estado_civil, 'ACTIVO', $1
      FROM (
        VALUES
          ('CI', '6543210', 'LP', 'LP',
           'María Fernanda', 'Quispe', 'Mamani', NULL,
           'Av. 16 de Julio N° 1420, Zona Central', '71234567',
           'maria.quispe@gmail.com', DATE '1988-03-14', 'CASADO'),

          ('CI', '7123456', 'LP', 'LP',
           'Juan Carlos', 'Apaza', 'Ticona', NULL,
           'Calle Potosí N° 850, Zona San Pedro', '72345678',
           'juan.apaza@hotmail.com', DATE '1982-07-22', 'CASADO'),

          ('CI', '8234567', 'SC', 'SC',
           'Ana Lucía', 'Flores', 'Vargas', 'de Flores',
           'Av. Busch N° 2100, Zona Miraflores', '73456789',
           'ana.flores@gmail.com', DATE '1990-11-05', 'CASADO'),

          ('CI', '9345678', 'LP', 'LP',
           'Roberto', 'Choque', 'Huanca', NULL,
           'Calle Comercio N° 1100, Zona Gran Poder', '74567890',
           'roberto.choque@gmail.com', DATE '1975-01-30', 'DIVORCIADO'),

          ('CI', '8456789', 'CB', 'CB',
           'Patricia', 'Rojas', 'Limachi', NULL,
           'Av. América N° 340, Zona Sopocachi', '75678901',
           'patricia.rojas@yahoo.com', DATE '1993-06-18', 'SOLTERO'),

          ('CI', '9567890', 'LP', 'LP',
           'Luis Fernando', 'Condori', 'Cruz', NULL,
           'Calle Sagárnaga N° 220, Zona Rosario', '76789012',
           'luis.condori@gmail.com', DATE '1987-09-12', 'SOLTERO'),

          ('CI', '8678901', 'OR', 'OR',
           'Carla Andrea', 'Mendoza', 'Sánchez', 'de Mendoza',
           'Av. 6 de Agosto N° 2750, Zona San Jorge', '77890123',
           'carla.mendoza@gmail.com', DATE '1985-04-25', 'CASADO'),

          ('CI', '9789012', 'LP', 'LP',
           'Diego Alejandro', 'Vargas', 'Pérez', NULL,
           'Calle Federico Zuazo N° 1650, Zona Central', '78901234',
           'diego.vargas@outlook.com', DATE '1991-12-08', 'SOLTERO'),

          ('CI', '8890123', 'PT', 'PT',
           'Silvia', 'Mamani', 'Callisaya', NULL,
           'Av. Buenos Aires N° 980, Zona Alto Lima', '79012345',
           'silvia.mamani@gmail.com', DATE '1980-08-17', 'VIUDO'),

          ('CI', '9901234', 'LP', 'LP',
           'Jorge Enrique', 'Torrez', 'Aguilar', NULL,
           'Calle Murillo N° 500, Zona Central', '70123456',
           'jorge.torrez@gmail.com', DATE '1978-02-28', 'CASADO'),

          ('CI', '8012345', 'LP', 'LP',
           'Gabriela', 'Calle', 'Quisbert', 'de Calle',
           'Av. Ballivián N° 1880, Zona Calacoto', '71123456',
           'gabriela.calle@gmail.com', DATE '1994-10-03', 'CASADO'),

          ('CI', '9123456', 'BE', 'BE',
           'Marco Antonio', 'Gutiérrez', 'López', NULL,
           'Calle 21 de Calacoto N° 30, Zona Calacoto', '72234567',
           'marco.gutierrez@hotmail.com', DATE '1983-05-19', 'DIVORCIADO'),

          ('CI', '8234568', 'LP', 'LP',
           'Valeria', 'Soria', 'Galindo', NULL,
           'Av. Arce N° 2670, Zona San Jorge', '73345678',
           'valeria.soria@gmail.com', DATE '1996-01-14', 'SOLTERO'),

          ('CI', '9345679', 'LP', 'LP',
           'Pablo Andrés', 'Loayza', 'Cárdenas', NULL,
           'Calle Hermanos Manchego N° 1340, Zona Central', '74456789',
           'pablo.loayza@gmail.com', DATE '1989-07-07', 'SOLTERO'),

          ('CI', '8456790', 'LP', 'LP',
           'Mónica', 'Céspedes', 'Arce', 'de Céspedes',
           'Av. Costanera N° 220, Zona Miraflores', '75567890',
           'monica.cespedes@gmail.com', DATE '1976-11-23', 'CASADO')
      ) AS seed(
        tipo_documento, numero_documento, complemento, expedido,
        nombres, apellido_paterno, apellido_materno, apellido_casada,
        domicilio, telefono, email, fecha_nacimiento, estado_civil
      )
      ON CONFLICT (tipo_documento, numero_documento, complemento, expedido)
      DO UPDATE SET
        nombres           = EXCLUDED.nombres,
        apellido_paterno  = EXCLUDED.apellido_paterno,
        apellido_materno  = EXCLUDED.apellido_materno,
        apellido_casada   = EXCLUDED.apellido_casada,
        domicilio         = EXCLUDED.domicilio,
        telefono          = EXCLUDED.telefono,
        email             = EXCLUDED.email,
        fecha_nacimiento  = EXCLUDED.fecha_nacimiento,
        estado_civil      = EXCLUDED.estado_civil,
        estado            = 'ACTIVO',
        _updated_at       = now(),
        _user_update      = EXCLUDED._user_created
      `,
      [actorId],
    );

    // -----------------------------------------------------------------
    // 5) 15 Personas Jurídicas (datos realistas - Bolivia)
    // -----------------------------------------------------------------
    await queryRunner.query(
      `
      INSERT INTO catalogo.persona_juridica (
        nit, razon_social, domicilio, telefono, email,
        estado, _user_created
      )
      SELECT seed.nit, seed.razon_social, seed.domicilio,
             seed.telefono, seed.email, 'ACTIVO', $1
      FROM (
        VALUES
          ('1023456789012', 'Constructora Andina S.R.L.',
           'Av. 6 de Agosto N° 2170, Zona San Jorge, La Paz',
           '2201122', 'contacto@constructoraandina.com.bo'),

          ('1023456789013', 'Comercial El Sol S.A.',
           'Calle Comercio N° 1240, Zona Central, La Paz',
           '2202233', 'ventas@comercialelsol.com.bo'),

          ('1023456789014', 'Transportes Illimani S.R.L.',
           'Av. Buenos Aires N° 1500, Zona Alto Lima, La Paz',
           '2203344', 'info@transportesillimani.com.bo'),

          ('1023456789015', 'Distribuidora La Paz S.A.',
           'Av. Arce N° 2850, Zona San Jorge, La Paz',
           '2204455', 'contacto@distribuidoralapaz.com.bo'),

          ('1023456789016', 'Servicios Integrales Bolivianos S.R.L.',
           'Calle Potosí N° 920, Zona San Pedro, La Paz',
           '2205566', 'servicios@sibolivianos.com.bo'),

          ('1023456789017', 'Industrias Metálicas Altiplano S.A.',
           'Av. Bolivia N° 420, Zona El Alto, La Paz',
           '2206677', 'contacto@industrialaltiplano.com.bo'),

          ('1023456789018', 'Consultora Estratégica Andina S.R.L.',
           'Av. 16 de Julio N° 1560, Zona Central, La Paz',
           '2207788', 'info@consultoraandina.com.bo'),

          ('1023456789019', 'Textiles Copacabana S.R.L.',
           'Calle Graneros N° 350, Zona Gran Poder, La Paz',
           '2208899', 'ventas@textilescopacabana.com.bo'),

          ('1023456789020', 'Farmacias Bolivianas S.A.',
           'Av. América N° 450, Zona Sopocachi, La Paz',
           '2209900', 'contacto@farmaciasbolivianas.com.bo'),

          ('1023456789021', 'Importadora del Sur S.R.L.',
           'Calle Murillo N° 780, Zona Central, La Paz',
           '2210011', 'importaciones@importadoradelsur.com.bo'),

          ('1023456789022', 'Constructora del Valle S.A.',
           'Av. Ballivián N° 1720, Zona Calacoto, La Paz',
           '2211122', 'obras@constructoradelvalle.com.bo'),

          ('1023456789023', 'Alimentos del Altiplano S.R.L.',
           'Av. Buenos Aires N° 2200, Zona Alto Lima, La Paz',
           '2212233', 'produccion@alimentosaltiplano.com.bo'),

          ('1023456789024', 'Tecnología y Sistemas S.R.L.',
           'Av. 6 de Agosto N° 2450, Zona San Jorge, La Paz',
           '2213344', 'soporte@tecnologiaysistemas.com.bo'),

          ('1023456789025', 'Logística Boliviana S.A.',
           'Av. Costanera N° 480, Zona Miraflores, La Paz',
           '2214455', 'operaciones@logisticaboliviana.com.bo'),

          ('1023456789026', 'Editorial Andina S.R.L.',
           'Calle Sagárnaga N° 580, Zona Rosario, La Paz',
           '2215566', 'contacto@editorialandina.com.bo')
      ) AS seed(nit, razon_social, domicilio, telefono, email)
      ON CONFLICT (nit) DO UPDATE SET
        razon_social = EXCLUDED.razon_social,
        domicilio    = EXCLUDED.domicilio,
        telefono     = EXCLUDED.telefono,
        email        = EXCLUDED.email,
        estado       = 'ACTIVO',
        _updated_at  = now(),
        _user_update = EXCLUDED._user_created
      `,
      [actorId],
    );

    console.log(
      '[SeedPersonasData] 15 personas naturales + 15 personas jurídicas + permisos OK',
    );
  }

  public down(): Promise<void> {
    throw new Error(
      'SeedPersonasData contiene datos con permisos asociados; no se revierte automáticamente para evitar borrar información en uso.',
    );
  }
}
