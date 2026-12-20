import {
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  RecoverEvent,
  RemoveEvent,
  UpdateEvent,
} from 'typeorm';
import {
  contextoAuditoriaActual,
  usuarioAuditoriaActual,
} from './contexto-auditoria';

type Fila = Record<string, unknown>;
type EventoEscritura =
  InsertEvent<any> | UpdateEvent<any> | RemoveEvent<any> | RecoverEvent<any>;

const UUID_VALIDO =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CAMPOS_SENSIBLES =
  /(password|contrasena|token|secret|credential|authorization|private.?key)/i;

/**
 * Aplica los usuarios de auditoría a las entidades y registra en
 * `public.bitacora_general` cada INSERT, UPDATE, DELETE lógico/físico y
 * RESTORE ejecutado mediante TypeORM en cualquier módulo del sistema.
 */
@EventSubscriber()
export class AuditoriaSubscriber implements EntitySubscriberInterface {
  private readonly estadosAnteriores = new WeakMap<
    object,
    Map<string, Fila | null>
  >();

  beforeInsert(event: InsertEvent<any>): void {
    this.aplicarUsuario(event, true);
  }

  async afterInsert(event: InsertEvent<any>): Promise<void> {
    const registroId = this.obtenerRegistroId(event);
    if (!registroId || this.esBitacora(event)) return;

    const nuevos =
      (await this.leerFila(event, registroId)) ??
      this.serializarEntidad(event, event.entity);
    await this.registrar(event, registroId, 'INSERT', null, nuevos);
  }

  async beforeUpdate(event: UpdateEvent<any>): Promise<void> {
    this.aplicarUsuario(event, false);
    await this.guardarEstadoAnterior(event);
  }

  async afterUpdate(event: UpdateEvent<any>): Promise<void> {
    const registroId = this.obtenerRegistroId(event);
    if (!registroId || this.esBitacora(event)) return;

    const anteriores =
      this.consumirEstadoAnterior(event, registroId) ??
      this.serializarEntidad(event, event.databaseEntity);
    const nuevos =
      (await this.leerFila(event, registroId)) ??
      this.serializarEntidad(event, event.entity);
    await this.registrar(event, registroId, 'UPDATE', anteriores, nuevos);
  }

  async beforeRemove(event: RemoveEvent<any>): Promise<void> {
    await this.guardarEstadoAnterior(event);
  }

  async afterRemove(event: RemoveEvent<any>): Promise<void> {
    const registroId = this.obtenerRegistroId(event);
    if (!registroId || this.esBitacora(event)) return;

    const anteriores =
      this.consumirEstadoAnterior(event, registroId) ??
      this.serializarEntidad(event, event.databaseEntity ?? event.entity);
    await this.registrar(event, registroId, 'DELETE', anteriores, null);
  }

  async beforeSoftRemove(event: RemoveEvent<any>): Promise<void> {
    await this.guardarEstadoAnterior(event);
  }

  async afterSoftRemove(event: RemoveEvent<any>): Promise<void> {
    const registroId = this.obtenerRegistroId(event);
    if (!registroId || this.esBitacora(event)) return;

    const anteriores =
      this.consumirEstadoAnterior(event, registroId) ??
      this.serializarEntidad(event, event.databaseEntity ?? event.entity);
    const nuevos =
      (await this.leerFila(event, registroId)) ??
      this.serializarEntidad(event, event.entity);
    await this.registrar(event, registroId, 'DELETE', anteriores, nuevos);
  }

  async beforeRecover(event: RecoverEvent<any>): Promise<void> {
    await this.guardarEstadoAnterior(event);
  }

  async afterRecover(event: RecoverEvent<any>): Promise<void> {
    const registroId = this.obtenerRegistroId(event);
    if (!registroId || this.esBitacora(event)) return;

    const anteriores =
      this.consumirEstadoAnterior(event, registroId) ??
      this.serializarEntidad(event, event.databaseEntity ?? event.entity);
    const nuevos =
      (await this.leerFila(event, registroId)) ??
      this.serializarEntidad(event, event.entity);
    await this.registrar(event, registroId, 'RESTORE', anteriores, nuevos);
  }

  private aplicarUsuario(
    event: InsertEvent<any> | UpdateEvent<any>,
    insertando: boolean,
  ): void {
    const usuarioId = usuarioAuditoriaActual();
    if (!usuarioId) return;

    const entidad = event.entity as Fila | undefined;
    if (!entidad) return;

    const columnas = insertando
      ? ['_user_created', 'user_created']
      : ['_user_update', 'user_update'];

    for (const nombreColumna of columnas) {
      const columna = event.metadata.findColumnWithDatabaseName(nombreColumna);
      if (!columna) continue;

      entidad[columna.propertyName] = usuarioId;
      for (const relacion of event.metadata.relations) {
        const usaColumna = relacion.joinColumns.some(
          (join) => join.databaseName === nombreColumna,
        );
        if (usaColumna) entidad[relacion.propertyName] = { id: usuarioId };
      }
    }
  }

  private async guardarEstadoAnterior(
    event: UpdateEvent<any> | RemoveEvent<any> | RecoverEvent<any>,
  ): Promise<void> {
    if (this.esBitacora(event)) return;
    const registroId = this.obtenerRegistroId(event);
    if (!registroId) return;

    const fila = await this.leerFila(event, registroId);
    const porRegistro =
      this.estadosAnteriores.get(event.queryRunner) ??
      new Map<string, Fila | null>();
    porRegistro.set(this.clave(event, registroId), fila);
    this.estadosAnteriores.set(event.queryRunner, porRegistro);
  }

  private consumirEstadoAnterior(
    event: EventoEscritura,
    registroId: string,
  ): Fila | null | undefined {
    const porRegistro = this.estadosAnteriores.get(event.queryRunner);
    const clave = this.clave(event, registroId);
    const fila = porRegistro?.get(clave);
    porRegistro?.delete(clave);
    return fila;
  }

  private async leerFila(
    event: EventoEscritura,
    registroId: string,
  ): Promise<Fila | null> {
    const columnasId = event.metadata.primaryColumns;
    const evento = event as any;
    const entidad = (evento.entity ?? evento.databaseEntity) as
      Fila | undefined;
    const entityId = evento.entityId as Fila | string | undefined;
    const valores = columnasId.map((columna) => {
      if (typeof entityId === 'string' && columnasId.length === 1)
        return entityId;
      return (
        (entityId as Fila | undefined)?.[columna.propertyName] ??
        entidad?.[columna.propertyName]
      );
    });
    if (
      !columnasId.length ||
      valores.some((valor) => valor === undefined || valor === null)
    )
      return null;

    const tabla = event.metadata.tablePath
      .split('.')
      .map((parte) => `"${parte.replace(/"/g, '""')}"`)
      .join('.');
    const condiciones = columnasId
      .map(
        (columna, indice) =>
          `registro."${columna.databaseName.replace(/"/g, '""')}" = $${indice + 1}`,
      )
      .join(' AND ');
    const filas = (await event.manager.query(
      `SELECT to_jsonb(registro) AS fila FROM ${tabla} registro WHERE ${condiciones} LIMIT 1`,
      valores,
    )) as Array<{ fila: Fila }>;

    return filas[0]?.fila ? this.redactar(filas[0].fila) : null;
  }

  private serializarEntidad(
    event: EventoEscritura,
    entidad?: unknown,
  ): Fila | null {
    if (!entidad || typeof entidad !== 'object') return null;
    const fila: Fila = {};
    for (const columna of event.metadata.columns) {
      const valor = (entidad as Fila)[columna.propertyName];
      if (valor !== undefined) fila[columna.databaseName] = valor;
    }
    return this.redactar(fila);
  }

  private redactar(fila: Fila): Fila {
    return Object.fromEntries(
      Object.entries(fila).map(([campo, valor]) => [
        campo,
        CAMPOS_SENSIBLES.test(campo) ? '[REDACTADO]' : valor,
      ]),
    );
  }

  private obtenerRegistroId(event: EventoEscritura): string | undefined {
    const primaryColumns = event.metadata.primaryColumns;
    if (primaryColumns.length !== 1) return undefined;

    const columna = primaryColumns[0];
    const evento = event as any;
    const entityId = evento.entityId as Fila | string | undefined;
    const entidad = (evento.entity ?? evento.databaseEntity) as
      Fila | undefined;
    const valor =
      (typeof entityId === 'string'
        ? entityId
        : entityId?.[columna.propertyName]) ?? entidad?.[columna.propertyName];
    return typeof valor === 'string' && UUID_VALIDO.test(valor)
      ? valor
      : undefined;
  }

  private async registrar(
    event: EventoEscritura,
    registroId: string,
    accion: 'INSERT' | 'UPDATE' | 'DELETE' | 'RESTORE',
    datosAnteriores: Fila | null,
    datosNuevos: Fila | null,
  ): Promise<void> {
    const contexto = contextoAuditoriaActual();
    await event.manager.query(
      `INSERT INTO public.bitacora_general
        (tabla_afectada, registro_id, accion, datos_anteriores, datos_nuevos, ip_origen, user_agent, usuario_id, fecha)
       VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6, $7, $8, now())`,
      [
        event.metadata.tablePath.slice(0, 100),
        registroId,
        accion,
        datosAnteriores === null ? null : JSON.stringify(datosAnteriores),
        datosNuevos === null ? null : JSON.stringify(datosNuevos),
        contexto?.ipOrigen ?? null,
        contexto?.userAgent ?? null,
        contexto?.usuarioId ?? null,
      ],
    );
  }

  private esBitacora(event: EventoEscritura): boolean {
    return event.metadata.tableName === 'bitacora_general';
  }

  private clave(event: EventoEscritura, registroId: string): string {
    return `${event.metadata.tablePath}:${registroId}`;
  }
}
