import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { PagoService } from './pago.service';
import { CreatePagoDto } from './dto/create-pago.dto';
import { UpdatePagoDto } from './dto/update-pago.dto';
import { QueryPagoDto } from './dto/query-pago.dto';

@ApiTags('Pagos')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('pagos')
export class PagoController {
  constructor(private readonly service: PagoService) {}

  @Post()
  crear(@Body() dto: CreatePagoDto, @IdUsuarioAutenticado() userId: string) {
    return this.service.crear(dto, userId);
  }

  @Get()
  listar(@Query() query: QueryPagoDto) {
    return this.service.listar(query);
  }

  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.service.buscarPorId(id);
  }

  @Get('tramite/:tramiteId')
  @ApiOperation({
    summary: 'Obtener pagos asociados a un trámite.',
  })
  obtenerPagosPorTramite(@Param('id') tramiteId: string) {
    return this.service.obtenerPagosPorTramite(tramiteId);
  }

  @Get('tramite/:tramiteId/historial')
  @ApiOperation({
    summary: 'Obtener historial de pagos de un trámite.',
  })
  obtenerHistorialPagos(
    @Param('id') tramiteId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.service.obtenerHistorialPagos(tramiteId, page, limit);
  }

  @Patch(':id')
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdatePagoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.actualizar(id, dto, userId);
  }

  @Patch(':id/simular-confirmacion-banco-union')
  @ApiOperation({
    summary: 'Simular confirmación de Banco Unión (DEMO, no real).',
  })
  simularConfirmacionBancoUnion(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.simularConfirmacionBancoUnion(id, userId);
  }

  @Patch(':id/estado')
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.cambiarEstado(id, userId);
  }
}
