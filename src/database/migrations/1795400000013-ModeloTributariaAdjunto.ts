import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Alinea nombres y campos de Tributaria con el modelo vigente.
 * Las columnas históricas se conservan para que los servicios existentes no
 * pierdan datos mientras se completa la migración de sus contratos.
 */
export class ModeloTributariaAdjunto1795400000013 implements MigrationInterface {
  name = 'ModeloTributariaAdjunto1795400000013';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      DECLARE par RECORD;
      BEGIN
        FOR par IN SELECT * FROM (VALUES
          ('transmision', 'liquidacion'),
          ('subtipo_tramite', 'subtipo'),
          ('requisito_tributario', 'requisitos_tributarios'),
          ('requisito_transmision', 'requisito_entregado'),
          ('sujeto_transmision', 'actuantes_operacion'),
          ('tributario_adjunto', 'adjunto')
        ) AS nombres(anterior, nuevo)
        LOOP
          IF to_regclass(format('tributaria.%I', par.anterior)) IS NOT NULL
             AND to_regclass(format('tributaria.%I', par.nuevo)) IS NULL THEN
            EXECUTE format('ALTER TABLE tributaria.%I RENAME TO %I', par.anterior, par.nuevo);
          END IF;
        END LOOP;
      END $$;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF to_regclass('tributaria.liquidacion') IS NOT NULL THEN
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='liquidacion' AND column_name='base_imponible_doc')
             AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='liquidacion' AND column_name='base_imponible_documental') THEN
            ALTER TABLE tributaria.liquidacion RENAME COLUMN base_imponible_doc TO base_imponible_documental;
          END IF;
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='liquidacion' AND column_name='base_imponible_dec')
             AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='liquidacion' AND column_name='base_imponible_declarada') THEN
            ALTER TABLE tributaria.liquidacion RENAME COLUMN base_imponible_dec TO base_imponible_declarada;
          END IF;
        END IF;

        IF to_regclass('tributaria.inmueble') IS NOT NULL
           AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='inmueble' AND column_name='gestion')
           AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='inmueble' AND column_name='gestion_catastro') THEN
          ALTER TABLE tributaria.inmueble RENAME COLUMN gestion TO gestion_catastro;
        END IF;

        IF to_regclass('tributaria.subtipo') IS NOT NULL
           AND to_regclass('tributaria.tipo_tramite_tributario') IS NOT NULL
           AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='subtipo' AND column_name='tipo_tramite_id')
           AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='subtipo' AND column_name='tipo_tramite_tributario_id') THEN
          ALTER TABLE tributaria.subtipo RENAME COLUMN tipo_tramite_id TO tipo_tramite_tributario_id;
        END IF;
        IF to_regclass('tributaria.subtipo') IS NOT NULL THEN
          ALTER TABLE tributaria.subtipo ADD COLUMN IF NOT EXISTS tipo_tramite_id uuid NULL;
          IF to_regclass('tributaria.tipo_tramite_tributario') IS NOT NULL AND to_regclass('tramite.tipo_tramite') IS NOT NULL THEN
            UPDATE tributaria.subtipo s
            SET tipo_tramite_id = t.id
            FROM tributaria.tipo_tramite_tributario legacy
            JOIN tramite.tipo_tramite t ON upper(trim(t.nombre)) = upper(trim(legacy.nombre))
            WHERE s.tipo_tramite_tributario_id = legacy.id AND s.tipo_tramite_id IS NULL;
          END IF;
        END IF;

        IF to_regclass('tributaria.alicuota') IS NOT NULL THEN
          ALTER TABLE tributaria.alicuota ADD COLUMN IF NOT EXISTS tipo_tramite_id uuid NULL;
          IF to_regclass('tributaria.subtipo') IS NOT NULL
             AND EXISTS (
               SELECT 1 FROM information_schema.columns
               WHERE table_schema='tributaria'
                 AND table_name='alicuota'
                 AND column_name='subtipo_tramite_id'
             ) THEN
            UPDATE tributaria.alicuota a SET tipo_tramite_id = s.tipo_tramite_id
            FROM tributaria.subtipo s
            WHERE a.subtipo_tramite_id = s.id AND a.tipo_tramite_id IS NULL;
          END IF;
        END IF;

        IF to_regclass('tributaria.requisitos_tributarios') IS NOT NULL THEN
          ALTER TABLE tributaria.requisitos_tributarios ADD COLUMN IF NOT EXISTS tipo_tramite_id uuid NULL;
          IF to_regclass('tributaria.subtipo') IS NOT NULL
             AND EXISTS (
               SELECT 1 FROM information_schema.columns
               WHERE table_schema='tributaria'
                 AND table_name='requisitos_tributarios'
                 AND column_name='subtipo_tramite_id'
             ) THEN
            UPDATE tributaria.requisitos_tributarios r SET tipo_tramite_id = s.tipo_tramite_id
            FROM tributaria.subtipo s
            WHERE r.subtipo_tramite_id = s.id AND r.tipo_tramite_id IS NULL;
          END IF;
        END IF;

        IF to_regclass('tributaria.actuantes_operacion') IS NOT NULL
           AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='actuantes_operacion' AND column_name='transmision_id')
           AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='actuantes_operacion' AND column_name='liquidacion_id') THEN
          ALTER TABLE tributaria.actuantes_operacion RENAME COLUMN transmision_id TO liquidacion_id;
        END IF;

        IF to_regclass('tributaria.calculo_tributario') IS NOT NULL
           AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='calculo_tributario' AND column_name='transmision_id')
           AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='calculo_tributario' AND column_name='liquidacion_id') THEN
          ALTER TABLE tributaria.calculo_tributario RENAME COLUMN transmision_id TO liquidacion_id;
        END IF;

        IF to_regclass('tributaria.requisito_entregado') IS NOT NULL THEN
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='requisito_entregado' AND column_name='transmision_id')
             AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='requisito_entregado' AND column_name='liquidacion_id') THEN
            ALTER TABLE tributaria.requisito_entregado RENAME COLUMN transmision_id TO liquidacion_id;
          END IF;
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='requisito_entregado' AND column_name='requisito_trib_id')
             AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='requisito_entregado' AND column_name='requisito_tributario_id') THEN
            ALTER TABLE tributaria.requisito_entregado RENAME COLUMN requisito_trib_id TO requisito_tributario_id;
          END IF;
          ALTER TABLE tributaria.requisito_entregado ADD COLUMN IF NOT EXISTS estado_revision varchar(20) NOT NULL DEFAULT 'PENDIENTE';
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='requisito_entregado' AND column_name='verificado_por')
             AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='requisito_entregado' AND column_name='fecha_verificacion') THEN
            UPDATE tributaria.requisito_entregado
            SET estado_revision = CASE
              WHEN verificado_por IS NOT NULL OR fecha_verificacion IS NOT NULL THEN 'VERIFICADO'
              ELSE 'PENDIENTE'
            END
            WHERE estado_revision = 'PENDIENTE';
          ELSE
            UPDATE tributaria.requisito_entregado SET estado_revision = 'PENDIENTE';
          END IF;
        END IF;

        IF to_regclass('tributaria.adjunto') IS NOT NULL THEN
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='adjunto' AND column_name='tamanio')
             AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='adjunto' AND column_name='tamano') THEN
            ALTER TABLE tributaria.adjunto RENAME COLUMN tamanio TO tamano;
          END IF;
          ALTER TABLE tributaria.adjunto ADD COLUMN IF NOT EXISTS requisito_entregado_id uuid NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE IF EXISTS tributaria.inmueble
        ADD COLUMN IF NOT EXISTS superficie_transferida numeric(14,2) NULL,
        ADD COLUMN IF NOT EXISTS zona varchar(120) NULL,
        ADD COLUMN IF NOT EXISTS tipo_inmueble varchar(80) NULL,
        ADD COLUMN IF NOT EXISTS unidad_medida varchar(30) NULL;
      ALTER TABLE IF EXISTS tributaria.mueble
        ADD COLUMN IF NOT EXISTS eslora numeric(12,2) NULL,
        ADD COLUMN IF NOT EXISTS material_construccion varchar(120) NULL,
        ADD COLUMN IF NOT EXISTS potencia_motor numeric(12,2) NULL,
        ADD COLUMN IF NOT EXISTS cilindrada numeric(12,2) NULL,
        ADD COLUMN IF NOT EXISTS procedencia varchar(120) NULL;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF to_regclass('tributaria.subtipo') IS NOT NULL
           AND to_regclass('tramite.tipo_tramite') IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_tributaria_subtipo_tipo_tramite') THEN
          ALTER TABLE tributaria.subtipo ADD CONSTRAINT fk_tributaria_subtipo_tipo_tramite
            FOREIGN KEY (tipo_tramite_id) REFERENCES tramite.tipo_tramite(id) ON DELETE RESTRICT NOT VALID;
        END IF;
        IF to_regclass('tributaria.alicuota') IS NOT NULL
           AND to_regclass('tramite.tipo_tramite') IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_tributaria_alicuota_tipo_tramite') THEN
          ALTER TABLE tributaria.alicuota ADD CONSTRAINT fk_tributaria_alicuota_tipo_tramite
            FOREIGN KEY (tipo_tramite_id) REFERENCES tramite.tipo_tramite(id) ON DELETE RESTRICT NOT VALID;
        END IF;
        IF to_regclass('tributaria.requisitos_tributarios') IS NOT NULL
           AND to_regclass('tramite.tipo_tramite') IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_tributaria_requisitos_tipo_tramite') THEN
          ALTER TABLE tributaria.requisitos_tributarios ADD CONSTRAINT fk_tributaria_requisitos_tipo_tramite
            FOREIGN KEY (tipo_tramite_id) REFERENCES tramite.tipo_tramite(id) ON DELETE RESTRICT NOT VALID;
        END IF;
        IF to_regclass('tributaria.adjunto') IS NOT NULL
           AND to_regclass('tributaria.requisito_entregado') IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_tributaria_adjunto_requisito_entregado') THEN
          ALTER TABLE tributaria.adjunto ADD CONSTRAINT fk_tributaria_adjunto_requisito_entregado
            FOREIGN KEY (requisito_entregado_id) REFERENCES tributaria.requisito_entregado(id) ON DELETE RESTRICT NOT VALID;
        END IF;
      END $$;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF to_regclass('tributaria.liquidacion') IS NOT NULL THEN
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='liquidacion' AND column_name='base_imponible_documental') THEN
            ALTER TABLE tributaria.liquidacion RENAME COLUMN base_imponible_documental TO base_imponible_doc;
          END IF;
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='liquidacion' AND column_name='base_imponible_declarada') THEN
            ALTER TABLE tributaria.liquidacion RENAME COLUMN base_imponible_declarada TO base_imponible_dec;
          END IF;
        END IF;
        IF to_regclass('tributaria.inmueble') IS NOT NULL
           AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='inmueble' AND column_name='gestion_catastro') THEN
          ALTER TABLE tributaria.inmueble RENAME COLUMN gestion_catastro TO gestion;
        END IF;
        IF to_regclass('tributaria.actuantes_operacion') IS NOT NULL
           AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='actuantes_operacion' AND column_name='liquidacion_id') THEN
          ALTER TABLE tributaria.actuantes_operacion RENAME COLUMN liquidacion_id TO transmision_id;
        END IF;
        IF to_regclass('tributaria.calculo_tributario') IS NOT NULL
           AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='calculo_tributario' AND column_name='liquidacion_id') THEN
          ALTER TABLE tributaria.calculo_tributario RENAME COLUMN liquidacion_id TO transmision_id;
        END IF;
        IF to_regclass('tributaria.requisito_entregado') IS NOT NULL THEN
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='requisito_entregado' AND column_name='liquidacion_id') THEN
            ALTER TABLE tributaria.requisito_entregado RENAME COLUMN liquidacion_id TO transmision_id;
          END IF;
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='requisito_entregado' AND column_name='requisito_tributario_id') THEN
            ALTER TABLE tributaria.requisito_entregado RENAME COLUMN requisito_tributario_id TO requisito_trib_id;
          END IF;
        END IF;
        IF to_regclass('tributaria.adjunto') IS NOT NULL
           AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='adjunto' AND column_name='tamano')
           AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='adjunto' AND column_name='tamanio') THEN
          ALTER TABLE tributaria.adjunto RENAME COLUMN tamano TO tamanio;
        END IF;
        IF to_regclass('tributaria.subtipo') IS NOT NULL THEN
          ALTER TABLE tributaria.subtipo DROP CONSTRAINT IF EXISTS fk_tributaria_subtipo_tipo_tramite;
          ALTER TABLE tributaria.subtipo DROP COLUMN IF EXISTS tipo_tramite_id;
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='tributaria' AND table_name='subtipo' AND column_name='tipo_tramite_tributario_id') THEN
            ALTER TABLE tributaria.subtipo RENAME COLUMN tipo_tramite_tributario_id TO tipo_tramite_id;
          END IF;
        END IF;
        ALTER TABLE IF EXISTS tributaria.alicuota DROP CONSTRAINT IF EXISTS fk_tributaria_alicuota_tipo_tramite;
        ALTER TABLE IF EXISTS tributaria.alicuota DROP COLUMN IF EXISTS tipo_tramite_id;
        ALTER TABLE IF EXISTS tributaria.requisitos_tributarios DROP CONSTRAINT IF EXISTS fk_tributaria_requisitos_tipo_tramite;
        ALTER TABLE IF EXISTS tributaria.requisitos_tributarios DROP COLUMN IF EXISTS tipo_tramite_id;
        ALTER TABLE IF EXISTS tributaria.adjunto DROP CONSTRAINT IF EXISTS fk_tributaria_adjunto_requisito_entregado;
      END $$;
    `);
    await queryRunner.query(`
      DO $$
      DECLARE par RECORD;
      BEGIN
        FOR par IN SELECT * FROM (VALUES
          ('adjunto', 'tributario_adjunto'),
          ('actuantes_operacion', 'sujeto_transmision'),
          ('requisito_entregado', 'requisito_transmision'),
          ('requisitos_tributarios', 'requisito_tributario'),
          ('subtipo', 'subtipo_tramite'),
          ('liquidacion', 'transmision')
        ) AS nombres(anterior, nuevo)
        LOOP
          IF to_regclass(format('tributaria.%I', par.anterior)) IS NOT NULL
             AND to_regclass(format('tributaria.%I', par.nuevo)) IS NULL THEN
            EXECUTE format('ALTER TABLE tributaria.%I RENAME TO %I', par.anterior, par.nuevo);
          END IF;
        END LOOP;
      END $$;
    `);
  }
}
