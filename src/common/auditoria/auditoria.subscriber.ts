import {
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
} from 'typeorm';
import { usuarioAuditoriaActual } from './contexto-auditoria';

/**
 * Módulo: Común / Auditoría
 * Archivo: auditoria.subscriber.ts
 *
 * Reemplaza los identificadores de auditoría enviados por los servicios
 * (`_user_created`, `_user_update`, `user_created`, `user_update`) por el
 * UUID del usuario autenticado en la petición.
 *
 * Motivo: los controladores de catálogos y aranceles usan un UUID fijo de
 * ejemplo que no existe en `seguridad.usuario`; sin este ajuste, cualquier
 * escritura falla por clave foránea (23503).
 */
@EventSubscriber()
export class AuditoriaSubscriber implements EntitySubscriberInterface {
  beforeInsert(event: InsertEvent<Record<string, unknown>>): void {
    this.aplicar(event, true);
  }

  beforeUpdate(event: UpdateEvent<Record<string, unknown>>): void {
    this.aplicar(event, false);
  }

  private aplicar(
    event: InsertEvent<Record<string, unknown>> | UpdateEvent<Record<string, unknown>>,
    insertando: boolean,
  ): void {
    const usuarioId = usuarioAuditoriaActual();
    if (!usuarioId) return;

    const entidad = event.entity as Record<string, unknown> | undefined;
    if (!entidad) return;

    const columnas = insertando
      ? ['_user_created', 'user_created']
      : ['_user_update', 'user_update'];

    for (const nombreColumna of columnas) {
      const columna = event.metadata.findColumnWithDatabaseName(nombreColumna);
      if (!columna) continue;

      entidad[columna.propertyName] = usuarioId;

      // Si la entidad expone la relación, se reemplaza también para que
      // TypeORM no persista el UUID fijo de la relación.
      for (const relacion of event.metadata.relations) {
        const usaColumna = relacion.joinColumns.some(
          (join) => join.databaseName === nombreColumna,
        );
        if (usaColumna) {
          entidad[relacion.propertyName] = { id: usuarioId };
        }
      }
    }
  }
}
