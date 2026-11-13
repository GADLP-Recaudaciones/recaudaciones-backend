import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';

interface SolicitudAutenticada {
  user?: {
    userId?: unknown;
  };
}

export const IdUsuarioAutenticado = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const userId = context.switchToHttp().getRequest<SolicitudAutenticada>()
      .user?.userId;

    if (typeof userId !== 'string' || !isUUID(userId)) {
      throw new UnauthorizedException(
        'El token no contiene un ID de usuario válido. Inicia sesión nuevamente.',
      );
    }

    return userId;
  },
);
