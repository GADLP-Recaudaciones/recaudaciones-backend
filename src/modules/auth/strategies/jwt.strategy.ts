import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Usuario } from '../../seguridad/usuario/entities/usuario.entity';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_SECRET')!,
    });
  }

  async validate(payload: any) {
    if (!payload?.sub || !payload?.username || !Array.isArray(payload.roles)) {
      throw new UnauthorizedException('El token no corresponde a un usuario autenticado');
    }

    const usuario = await this.usuarioRepository.findOne({
      where: {
        username: payload.username,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    return {
      userId: payload.user_id ?? payload.sub,
      usuarioId: usuario?.id ?? null,
      username: payload.username,
      name: payload.name,
      email: payload.email,
      roles: payload.roles,
      permissions: payload.permissions ?? [],
    };
  }
}