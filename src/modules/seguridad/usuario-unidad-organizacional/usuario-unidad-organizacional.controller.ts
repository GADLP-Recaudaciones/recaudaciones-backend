/**
 * Módulo: Seguridad / UsuarioUnidadOrganizacional
 * Archivo: usuario-unidad-organizacional.controller.ts
 *
 * Endpoints para gestionar las unidades organizacionales ADICIONALES
 * de un usuario.
 *
 * La unidad principal sigue viviendo en usuario.unidad_organizacional_id
 * y NO se modifica desde este controlador.
 */

import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { UsuarioUnidadOrganizacionalService } from './usuario-unidad-organizacional.service';
import { AsignarVariasUnidadesDto } from './dto/asignar-varias-unidades.dto';
import { DesactivarVariasUnidadesDto } from './dto/desactivar-varias-unidades.dto';
import { IdUsuarioAutenticado } from '../../auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Seguridad / UsuarioUnidadOrganizacional')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('usuario-unidad-organizacional')
export class UsuarioUnidadOrganizacionalController {
  constructor(
    private readonly service: UsuarioUnidadOrganizacionalService,
  ) {}

  /**
   * GET /usuario-unidad-organizacional/usuario/:usuario_id
   *
   * Devuelve la unidad principal del usuario y sus unidades adicionales
   * activas.
   */
  @Get('usuario/:usuario_id')
  @ApiOperation({
    summary: 'Listar unidades organizacionales de un usuario',
    description:
      'Devuelve la unidad principal (usuario.unidad_organizacional_id) y las unidades adicionales activas registradas en la tabla puente.',
  })
  @ApiParam({
    name: 'usuario_id',
    description: 'Identificador UUID del usuario.',
  })
  @ApiResponse({ status: 200, description: 'Unidades obtenidas correctamente.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  listarPorUsuario(@Param('usuario_id') usuario_id: string) {
    return this.service.listarPorUsuario(usuario_id);
  }

  /**
   * POST /usuario-unidad-organizacional/usuario/:usuario_id/unidades
   */
  @Post('usuario/:usuario_id/unidades')
  @ApiOperation({
    summary: 'Asignar varias unidades adicionales a un usuario',
    description:
      'Asigna varias unidades organizacionales adicionales (distintas de la principal) a un usuario en una sola operación.',
  })
  @ApiParam({ name: 'usuario_id', description: 'Identificador UUID del usuario.' })
  @ApiResponse({ status: 201, description: 'Unidades asignadas correctamente.' })
  @ApiResponse({ status: 404, description: 'Usuario o unidades no encontradas.' })
  @ApiResponse({
    status: 409,
    description:
      'Una o varias unidades ya están asignadas, la unidad es la principal o el usuario está inactivo.',
  })
  asignarVarias(
    @Param('usuario_id') usuario_id: string,
    @Body() dto: AsignarVariasUnidadesDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.asignarVarias(usuario_id, dto, userId);
  }

  /**
   * PATCH /usuario-unidad-organizacional/usuario/:usuario_id/desactivar-unidades
   */
  @Patch('usuario/:usuario_id/desactivar-unidades')
  @ApiOperation({
    summary: 'Desactivar varias unidades adicionales de un usuario',
    description:
      'Desactiva varias unidades adicionales mediante eliminación lógica, conservando el historial.',
  })
  @ApiParam({ name: 'usuario_id', description: 'Identificador UUID del usuario.' })
  @ApiResponse({ status: 200, description: 'Unidades desactivadas correctamente.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  @ApiResponse({
    status: 409,
    description: 'Una o varias asignaciones no existen o ya están inactivas.',
  })
  desactivarVarias(
    @Param('usuario_id') usuario_id: string,
    @Body() dto: DesactivarVariasUnidadesDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.desactivarVarias(usuario_id, dto, userId);
  }
}