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
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
  socket?: { remoteAddress?: string };
  connection?: { remoteAddress?: string };
}

const UUID_VALIDO =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Módulo: Común / Auditoría
 * Archivo: auditoria.interceptor.ts
 *
 * Publica el UUID del usuario autenticado en el contexto asíncrono de la
 * petición para que `AuditoriaSubscriber` lo use al persistir.
 */
@Injectable()
export class AuditoriaInterceptor implements NestInterceptor {
  intercept(
    contexto: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    const peticion = contexto.switchToHttp().getRequest<PeticionAutenticada>();
    const usuarioId = peticion.user?.usuarioId;
    const ipOrigen =
      this.valorHeader(peticion.headers?.['x-forwarded-for'])
        ?.split(',')[0]
        ?.trim() ??
      this.valorHeader(peticion.headers?.['x-real-ip']) ??
      peticion.ip ??
      peticion.socket?.remoteAddress ??
      peticion.connection?.remoteAddress;
    const userAgent = this.valorHeader(peticion.headers?.['user-agent']);
    const datosContexto = {
      ...(usuarioId && UUID_VALIDO.test(usuarioId) ? { usuarioId } : {}),
      ...(ipOrigen ? { ipOrigen: ipOrigen.slice(0, 50) } : {}),
      ...(userAgent ? { userAgent } : {}),
    };

    // La suscripción se hace dentro de `run` para que el contexto
    // asíncrono siga disponible durante todo el manejador.
    return new Observable((suscriptor) =>
      almacenAuditoria.run(datosContexto, () =>
        next.handle().subscribe(suscriptor),
      ),
    );
  }

  private valorHeader(
    valor: string | string[] | undefined,
  ): string | undefined {
    return Array.isArray(valor) ? valor[0] : valor;
  }
}
