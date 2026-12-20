import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Módulo: Común / Auditoría
 * Archivo: contexto-auditoria.ts
 *
 * Guarda el UUID del usuario autenticado durante la petición. Los
 * servicios existentes siguen recibiendo un identificador fijo, pero el
 * subscriber de TypeORM lo reemplaza por el usuario real antes de
 * insertar o actualizar.
 */
export interface ContextoAuditoria {
  usuarioId?: string;
  ipOrigen?: string;
  userAgent?: string;
}

export const almacenAuditoria = new AsyncLocalStorage<ContextoAuditoria>();

export function usuarioAuditoriaActual(): string | undefined {
  return almacenAuditoria.getStore()?.usuarioId;
}

export function contextoAuditoriaActual(): ContextoAuditoria | undefined {
  return almacenAuditoria.getStore();
}

export function establecerUsuarioAuditoria(usuarioId: string): void {
  const contexto = almacenAuditoria.getStore();
  if (contexto) contexto.usuarioId = usuarioId;
}
