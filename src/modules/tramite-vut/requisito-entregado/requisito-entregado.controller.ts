import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { RequisitoEntregadoService } from './requisito-entregado.service';
import { UpdateRequisitoEntregadoDto } from './dto/update-requisito-entregado.dto';

@ApiTags('Trámite VUT / Requisitos entregados')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('requisitos-entregados')
export class RequisitoEntregadoController {
  constructor(private readonly service: RequisitoEntregadoService) {}

  @Get('ingreso/:ingresoId')
  @ApiOperation({
    summary: 'Listar requisitos de un ingreso VUT con su revisión y adjuntos.',
  })
  listarPorIngreso(@Param('ingresoId', ParseUUIDPipe) ingresoId: string) {
    return this.service.listarPorIngreso(ingresoId);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar estado de revisión u observación del requisito.',
  })
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRequisitoEntregadoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.actualizar(id, dto, userId);
  }
}
