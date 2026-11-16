import { Controller, Get, Patch, Param, UseGuards } from '@nestjs/common';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
  ApiInternalServerErrorResponse,
  ApiForbiddenResponse,
} from '@nestjs/swagger';

import { AuthGuard } from '@nestjs/passport';

import { CotizacionDetalleService } from './cotizacion-detalle.service';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tramite-VUT / Cotizacion - detalles')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('tramite-vut/cotizacion-detalles')
export class CotizacionDetalleController {
  constructor(
    private readonly cotizacionDetalleService: CotizacionDetalleService,
  ) {}

  /**
   * Listar detalles de una cotización.
   */
  @Get('cotizacion/:cotizacionId')
  @ApiOperation({
    summary: 'Listar detalles de una cotización',
    description:
      'Obtiene todos los detalles asociados a una cotización específica, incluyendo información del detalle arancelario y tarifa.',
  })
  @ApiParam({
    name: 'cotizacionId',
    description: 'Identificador UUID de la cotización.',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiOkResponse({
    description: 'Detalles de la cotización obtenidos correctamente.',
  })
  @ApiNotFoundResponse({
    description: 'No se encontró la cotización solicitada.',
  })
  @ApiUnauthorizedResponse({
    description: 'No autenticado. Token JWT inválido o ausente.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Error interno al obtener los detalles.',
  })
  listarPorCotizacion(@Param('cotizacionId') cotizacionId: string) {
    return this.cotizacionDetalleService.listarPorCotizacion(cotizacionId);
  }

  /**
   * Buscar detalle por ID.
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener detalle de cotización por ID',
    description:
      'Busca un detalle específico e incluye sus relaciones: cotización, detalle arancelario, tarifa y usuario creador.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del detalle de cotización.',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @ApiOkResponse({
    description: 'Detalle de cotización encontrado correctamente.',
  })
  @ApiNotFoundResponse({
    description: 'No se encontró el detalle de cotización solicitado.',
  })
  @ApiUnauthorizedResponse({
    description: 'No autenticado. Token JWT inválido o ausente.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Error interno al obtener el detalle.',
  })
  buscarPorId(@Param('id') id: string) {
    return this.cotizacionDetalleService.buscarPorId(id);
  }

  /**
   * Cambiar estado de un detalle.
   */
  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Activar o inactivar un detalle de cotización',
    description: `
Permite cambiar el estado del detalle mediante una transición automática.

**Estados posibles:**

- ACTIVO → INACTIVO: realiza una baja lógica y registra fecha y usuario.
- INACTIVO → ACTIVO: reactiva el detalle y limpia los datos de baja.

No elimina físicamente el registro.
    `,
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del detalle de cotización.',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @ApiOkResponse({
    description: 'Estado del detalle cambiado correctamente.',
    schema: {
      example: {
        message: 'El detalle de cotización fue inactivado correctamente.',
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'No se encontró el detalle de cotización solicitado.',
  })
  @ApiUnauthorizedResponse({
    description: 'No autenticado. Token JWT inválido o ausente.',
  })
  @ApiForbiddenResponse({
    description: 'No tiene permisos para cambiar el estado.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Error interno al cambiar el estado.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.cotizacionDetalleService.cambiarEstado(id, userId);
  }
}
