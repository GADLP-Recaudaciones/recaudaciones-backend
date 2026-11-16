import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { almacenAuditoria } from './contexto-auditoria';

interface PeticionAutenticada {
  user?: { usuarioId?: string };
}

/**
 * Módulo: Común / Auditoría
 * Archivo: auditoria.interceptor.ts
 *
 * Publica el UUID del usuario autenticado en el contexto asíncrono de la
 * petición para que `AuditoriaSubscriber` lo use al persistir.
 */
@Injectable()
export class AuditoriaInterceptor implements NestInterceptor {
  intercept(contexto: ExecutionContext, next: CallHandler): Observable<unknown> {
    const peticion = contexto
      .switchToHttp()
      .getRequest<PeticionAutenticada>();
    const usuarioId = peticion.user?.usuarioId;

    if (!usuarioId) return next.handle();

    // La suscripción se hace dentro de `run` para que el contexto
    // asíncrono siga disponible durante todo el manejador.
    return new Observable((suscriptor) =>
      almacenAuditoria.run({ usuarioId }, () =>
        next.handle().subscribe(suscriptor),
      ),
    );
  }
}
