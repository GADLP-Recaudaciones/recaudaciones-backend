import { MigrationInterface, QueryRunner } from 'typeorm';

/** Usa tramite.estado_tramite como única fuente del paso tributario. */
export class EstadoTramiteComoProgresoTributario1795500000002
  implements MigrationInterface
{
  name = 'EstadoTramiteComoProgresoTributario1795500000002';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      DECLARE existe_paso_actual boolean;
      BEGIN
        IF to_regclass('tributaria.liquidacion') IS NULL THEN
          RETURN;
        END IF;

        SELECT EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'tributaria'
            AND table_name = 'liquidacion'
            AND column_name = 'paso_actual'
        ) INTO existe_paso_actual;

        IF existe_paso_actual THEN
          UPDATE tramite.tramite t
          SET estado_tramite = CASE l.paso_actual
            WHEN 'BIEN' THEN 'BIEN_SERVICIOS'
            WHEN 'VALORACION' THEN 'LIQUIDACION'
            WHEN 'CONTROL' THEN 'FINALIZACION'
            WHEN 'ENTREGA' THEN 'FINALIZACION'
            ELSE l.paso_actual
          END
          FROM tributaria.liquidacion l
          WHERE l.tramite_id = t.id
            AND l.paso_actual IN (
              'SOLICITUD', 'DOCUMENTOS', 'PARTICIPANTES', 'BIEN',
              'BIEN_SERVICIOS', 'VALORACION', 'LIQUIDACION', 'PAGO',
              'CONTROL', 'ENTREGA', 'FINALIZACION'
            )
            AND (
              t.estado_tramite IS NULL
              OR t.estado_tramite = 'REGISTRADO'
              OR CASE l.paso_actual
                WHEN 'SOLICITUD' THEN 0
                WHEN 'DOCUMENTOS' THEN 1
                WHEN 'PARTICIPANTES' THEN 2
                WHEN 'BIEN' THEN 3
                WHEN 'BIEN_SERVICIOS' THEN 3
                WHEN 'VALORACION' THEN 4
                WHEN 'LIQUIDACION' THEN 4
                WHEN 'PAGO' THEN 5
                WHEN 'CONTROL' THEN 6
                WHEN 'ENTREGA' THEN 6
                WHEN 'FINALIZACION' THEN 6
                ELSE -1
              END >= CASE t.estado_tramite
                WHEN 'SOLICITUD' THEN 0
                WHEN 'DOCUMENTOS' THEN 1
                WHEN 'PARTICIPANTES' THEN 2
                WHEN 'BIEN' THEN 3
                WHEN 'BIEN_SERVICIOS' THEN 3
                WHEN 'VALORACION' THEN 4
                WHEN 'LIQUIDACION' THEN 4
                WHEN 'PAGO' THEN 5
                WHEN 'CONTROL' THEN 6
                WHEN 'ENTREGA' THEN 6
                WHEN 'FINALIZACION' THEN 6
                ELSE -1
              END
            );

          ALTER TABLE tributaria.liquidacion DROP COLUMN paso_actual;
        END IF;
      END $$;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF to_regclass('tributaria.liquidacion') IS NOT NULL THEN
          ALTER TABLE tributaria.liquidacion
            ADD COLUMN IF NOT EXISTS paso_actual varchar(30) NOT NULL DEFAULT 'SOLICITUD';

          UPDATE tributaria.liquidacion l
          SET paso_actual = COALESCE(t.estado_tramite, 'SOLICITUD')
          FROM tramite.tramite t
          WHERE t.id = l.tramite_id;
        END IF;
      END $$;
    `);
  }
}
