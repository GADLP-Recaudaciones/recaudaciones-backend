import { Controller, Get, Patch, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { CotizacionDetalleService } from './cotizacion-detalle.service';

const userId = '8b461287-8416-412e-84e7-b5c77615ea2a';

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
  listarPorCotizacion(@Param('cotizacionId') cotizacionId: string) {
    return this.cotizacionDetalleService.listarPorCotizacion(cotizacionId);
  }

  /**
   * Buscar detalle por ID.
   */
  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.cotizacionDetalleService.buscarPorId(id);
  }

  /**
   * Cambiar estado de un detalle.
   */
  @Patch(':id/estado')
  cambiarEstado(@Param('id') id: string) {
    return this.cotizacionDetalleService.cambiarEstado(id, userId);
  }
}
