import { MigrationInterface, QueryRunner } from 'typeorm';

/** Reemplaza las referencias al catálogo dependencia por unidades organizacionales y elimina su tabla. */
export class RemoveCatalogoDependencia1795286400000 implements MigrationInterface {
  name = 'RemoveCatalogoDependencia1795286400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const dependenciaRows: unknown = await queryRunner.query(
      `SELECT to_regclass('catalogo.dependencia') AS tabla`,
    );

    if (
      !Array.isArray(dependenciaRows) ||
      !(dependenciaRows as { tabla: string | null }[])[0]?.tabla
    ) {
      // Instalaciones nuevas ya usan seguridad.unidad_organizacional.
      return;
    }

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM catalogo.dependencia
          WHERE char_length(codigo) > 30 OR char_length(nombre) > 200
        ) THEN
          RAISE EXCEPTION
            'No se puede migrar catalogo.dependencia: hay códigos o nombres que superan los límites de seguridad.unidad_organizacional.';
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE TEMP TABLE dependencia_unidad_migracion ON COMMIT DROP AS
      SELECT
        d.id AS dependencia_id,
        COALESCE(
          (
            SELECT u.id
            FROM seguridad.unidad_organizacional u
            WHERE upper(trim(u.codigo)) = upper(trim(d.codigo))
            ORDER BY u.id
            LIMIT 1
          ),
          d.id
        ) AS unidad_id
      FROM catalogo.dependencia d
    `);

    // Copia registros que todavía no estén representados por código o ID.
    await queryRunner.query(`
      INSERT INTO seguridad.unidad_organizacional (
        id, codigo, nombre, tipo, unidad_superior_id, estado,
        _created_at, _updated_at, _deleted_at,
        usuario_creador_id, usuario_actualizador_id, usuario_eliminador_id
      )
      SELECT
        m.unidad_id,
        d.codigo,
        d.nombre,
        'UNIDAD',
        NULL,
        d.estado,
        d._created_at,
        d._updated_at,
        d._deleted_at,
        d._user_created,
        d._user_update,
        d._user_delete
      FROM catalogo.dependencia d
      JOIN dependencia_unidad_migracion m ON m.dependencia_id = d.id
      WHERE NOT EXISTS (
        SELECT 1 FROM seguridad.unidad_organizacional u WHERE u.id = m.unidad_id
      )
    `);

    // Retira las FK antiguas dinámicamente para no depender de nombres generados.
    await queryRunner.query(`
      DO $$
      DECLARE fk record;
      BEGIN
        FOR fk IN
          SELECT conrelid::regclass AS tabla, conname
          FROM pg_constraint
          WHERE contype = 'f'
            AND confrelid = 'catalogo.dependencia'::regclass
        LOOP
          EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', fk.tabla, fk.conname);
        END LOOP;
      END $$;
    `);

    await queryRunner.query(`
      UPDATE arancel.arancel_general a
      SET dependencia_id = m.unidad_id
      FROM dependencia_unidad_migracion m
      WHERE a.dependencia_id = m.dependencia_id
    `);
    await queryRunner.query(`
      UPDATE arancel.tipo_tramite_catalogo t
      SET dependencia_ejecutora_id = m.unidad_id
      FROM dependencia_unidad_migracion m
      WHERE t.dependencia_ejecutora_id = m.dependencia_id
    `);
    await queryRunner.query(`
      UPDATE tramite_vut.derivacion d
      SET dependencia_destino_id = m.unidad_id
      FROM dependencia_unidad_migracion m
      WHERE d.dependencia_destino_id = m.dependencia_id
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'catalogo'
            AND table_name = 'cuenta_bancaria'
            AND column_name = 'dependencia_id'
        ) THEN
          EXECUTE '
            UPDATE catalogo.cuenta_bancaria cuenta
            SET unidad_organizacional_id = migracion.unidad_id
            FROM dependencia_unidad_migracion migracion
            WHERE cuenta.dependencia_id = migracion.dependencia_id
          ';
          EXECUTE 'ALTER TABLE catalogo.cuenta_bancaria DROP COLUMN dependencia_id';
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE arancel.arancel_general
      RENAME COLUMN dependencia_id TO unidad_organizacional_id
    `);
    await queryRunner.query(`
      ALTER TABLE arancel.tipo_tramite_catalogo
      RENAME COLUMN dependencia_ejecutora_id TO unidad_organizacional_ejecutora_id
    `);
    await queryRunner.query(`
      ALTER TABLE tramite_vut.derivacion
      RENAME COLUMN dependencia_destino_id TO unidad_organizacional_destino_id
    `);

    await queryRunner.query(`
      ALTER TABLE arancel.arancel_general
      ADD CONSTRAINT fk_arancel_general_unidad_organizacional
      FOREIGN KEY (unidad_organizacional_id)
      REFERENCES seguridad.unidad_organizacional(id) ON DELETE RESTRICT
    `);
    await queryRunner.query(`
      ALTER TABLE arancel.tipo_tramite_catalogo
      ADD CONSTRAINT fk_tipo_tramite_unidad_organizacional
      FOREIGN KEY (unidad_organizacional_ejecutora_id)
      REFERENCES seguridad.unidad_organizacional(id) ON DELETE RESTRICT
    `);
    await queryRunner.query(`
      ALTER TABLE tramite_vut.derivacion
      ADD CONSTRAINT fk_derivacion_unidad_organizacional
      FOREIGN KEY (unidad_organizacional_destino_id)
      REFERENCES seguridad.unidad_organizacional(id) ON DELETE RESTRICT
    `);

    await queryRunner.query('DROP TABLE catalogo.dependencia');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE catalogo.dependencia (
        id uuid PRIMARY KEY,
        codigo text NOT NULL UNIQUE,
        nombre text NOT NULL,
        abreviacion text NULL,
        es_unidad_desconcentrada boolean NOT NULL DEFAULT false,
        estado text NOT NULL DEFAULT 'ACTIVO',
        _created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        _updated_at timestamptz NULL,
        _deleted_at timestamptz NULL,
        _user_created uuid NOT NULL,
        _user_update uuid NULL,
        _user_delete uuid NULL
      )
    `);

    await queryRunner.query(`
      INSERT INTO catalogo.dependencia (
        id, codigo, nombre, estado, _created_at, _updated_at, _deleted_at,
        _user_created, _user_update, _user_delete
      )
      SELECT DISTINCT u.id, u.codigo, u.nombre, u.estado, u._created_at,
        u._updated_at, u._deleted_at, u.usuario_creador_id,
        u.usuario_actualizador_id, u.usuario_eliminador_id
      FROM seguridad.unidad_organizacional u
      WHERE u.id IN (
        SELECT unidad_organizacional_id FROM arancel.arancel_general
        UNION SELECT unidad_organizacional_ejecutora_id FROM arancel.tipo_tramite_catalogo
        UNION SELECT unidad_organizacional_destino_id FROM tramite_vut.derivacion
        UNION SELECT unidad_organizacional_id FROM catalogo.cuenta_bancaria
      )
    `);

    await queryRunner.query(`
      ALTER TABLE arancel.arancel_general
      DROP CONSTRAINT fk_arancel_general_unidad_organizacional
    `);
    await queryRunner.query(`
      ALTER TABLE arancel.tipo_tramite_catalogo
      DROP CONSTRAINT fk_tipo_tramite_unidad_organizacional
    `);
    await queryRunner.query(`
      ALTER TABLE tramite_vut.derivacion
      DROP CONSTRAINT fk_derivacion_unidad_organizacional
    `);

    await queryRunner.query(`
      ALTER TABLE catalogo.cuenta_bancaria
      ADD COLUMN IF NOT EXISTS dependencia_id uuid NULL
    `);
    await queryRunner.query(`
      UPDATE catalogo.cuenta_bancaria
      SET dependencia_id = unidad_organizacional_id
      WHERE unidad_organizacional_id IS NOT NULL
    `);
    await queryRunner.query(`
      ALTER TABLE catalogo.cuenta_bancaria
      ADD CONSTRAINT fk_cuenta_bancaria_dependencia
      FOREIGN KEY (dependencia_id) REFERENCES catalogo.dependencia(id) ON DELETE RESTRICT
    `);

    await queryRunner.query(`
      ALTER TABLE arancel.arancel_general
      RENAME COLUMN unidad_organizacional_id TO dependencia_id
    `);
    await queryRunner.query(`
      ALTER TABLE arancel.tipo_tramite_catalogo
      RENAME COLUMN unidad_organizacional_ejecutora_id TO dependencia_ejecutora_id
    `);
    await queryRunner.query(`
      ALTER TABLE tramite_vut.derivacion
      RENAME COLUMN unidad_organizacional_destino_id TO dependencia_destino_id
    `);

    await queryRunner.query(`
      ALTER TABLE arancel.arancel_general
      ADD CONSTRAINT fk_arancel_general_dependencia
      FOREIGN KEY (dependencia_id) REFERENCES catalogo.dependencia(id) ON DELETE RESTRICT
    `);
    await queryRunner.query(`
      ALTER TABLE arancel.tipo_tramite_catalogo
      ADD CONSTRAINT fk_tipo_tramite_dependencia
      FOREIGN KEY (dependencia_ejecutora_id) REFERENCES catalogo.dependencia(id) ON DELETE RESTRICT
    `);
    await queryRunner.query(`
      ALTER TABLE tramite_vut.derivacion
      ADD CONSTRAINT fk_derivacion_dependencia
      FOREIGN KEY (dependencia_destino_id) REFERENCES catalogo.dependencia(id) ON DELETE RESTRICT
    `);
  }
}
