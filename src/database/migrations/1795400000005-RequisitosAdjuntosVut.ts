import { MigrationInterface, QueryRunner } from 'typeorm';

/** Seguimiento documental individual y archivos asociados a cada requisito VUT. */
export class RequisitosAdjuntosVut1795400000005 implements MigrationInterface {
  name = 'RequisitosAdjuntosVut1795400000005';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tramite_vut.requisito_entregado (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        ingreso_tramite_id uuid NOT NULL REFERENCES tramite_vut.ingreso_tramite(id) ON DELETE RESTRICT,
        arancel_requisito_id uuid NOT NULL REFERENCES arancel.arancel_requisito(id) ON DELETE RESTRICT,
        estado_revision varchar(30) NOT NULL DEFAULT 'PENDIENTE',
        observacion text,
        estado varchar(20) NOT NULL DEFAULT 'ACTIVO',
        _created_at timestamptz NOT NULL DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid NOT NULL,
        _user_update uuid,
        _user_delete uuid,
        CONSTRAINT uq_vut_requisito_entregado_ingreso_arancel UNIQUE (ingreso_tramite_id, arancel_requisito_id)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tramite_vut.adjunto (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        requisito_entregado_id uuid NOT NULL REFERENCES tramite_vut.requisito_entregado(id) ON DELETE RESTRICT,
        nombre_origen varchar(255) NOT NULL,
        nombre_archivo varchar(255) NOT NULL,
        ruta varchar(500) NOT NULL,
        mime_type varchar(150) NOT NULL,
        extension varchar(15) NOT NULL,
        descripcion text,
        estado varchar(20) NOT NULL DEFAULT 'ACTIVO',
        _created_at timestamptz NOT NULL DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid NOT NULL,
        _user_update uuid,
        _user_delete uuid
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_vut_req_entregado_ingreso ON tramite_vut.requisito_entregado(ingreso_tramite_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_vut_adjunto_requisito ON tramite_vut.adjunto(requisito_entregado_id)`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS tramite_vut.adjunto`);
    await queryRunner.query(
      `DROP TABLE IF EXISTS tramite_vut.requisito_entregado`,
    );
  }
}
