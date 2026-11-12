import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { CotizacionService } from './cotizacion.service';
import { CreateCotizacionDto } from './dto/create-cotizacion.dto';
import { QueryCotizacionDto } from './dto/query-cotizacion.dto';

// Identificador temporal del usuario responsable de las operaciones.
const userId = '8b461287-8416-412e-84e7-b5c77615ea2a';

@UseGuards(AuthGuard('jwt'))
@Controller('tramite-vut/cotizaciones')
export class CotizacionController {
  constructor(private readonly cotizacionService: CotizacionService) {}

  @Post()
  crear(@Body() dto: CreateCotizacionDto) {
    return this.cotizacionService.crear(dto, userId);
  }

  @Get()
  listar(@Query() query: QueryCotizacionDto) {
    return this.cotizacionService.listar(query);
  }

  @Get('numero/:numero')
  buscarPorNumero(@Param('numero') numero: string) {
    return this.cotizacionService.buscarPorNumero(numero);
  }

  @Get('tramite/:tramiteId')
  listarPorTramite(
    @Param('tramiteId') tramiteId: string,
    @Query() query: QueryCotizacionDto,
  ) {
    return this.cotizacionService.listarPorTramite(tramiteId, query);
  }

  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.cotizacionService.buscarPorId(id);
  }

  @Patch(':id/estado')
  cambiarEstado(@Param('id') id: string) {
    return this.cotizacionService.cambiarEstado(id, userId);
  }
}
