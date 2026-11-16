import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { RequisitoEntregadoService } from './requisito-entregado.service';
import { CreateRequisitoEntregadoDto } from './dto/create-requisito-entregado.dto';
import { UpdateRequisitoEntregadoDto } from './dto/update-requisito-entregado.dto';
import { QueryRequisitoEntregadoDto } from './dto/query-requisito-entregado.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tramite-VUT / Requisitos entregados')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('requisitos-entregados')
export class RequisitoEntregadoController {
  constructor(
    private readonly requisitoEntregadoService: RequisitoEntregadoService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Registrar un requisito para un trámite' })
  @ApiResponse({
    status: 201,
    description: 'Requisito registrado correctamente.',
  })
  @ApiResponse({
    status: 409,
    description: 'El requisito ya está registrado para el trámite.',
  })
  crear(
    @Body() dto: CreateRequisitoEntregadoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.requisitoEntregadoService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar requisitos entregados',
    description:
      'Permite filtrar, ordenar y paginar los requisitos registrados.',
  })
  listar(@Query() query: QueryRequisitoEntregadoDto) {
    return this.requisitoEntregadoService.listar(query);
  }

  @Get('tramite/:tramiteId')
  @ApiOperation({
    summary: 'Listar requisitos de un trámite',
  })
  listarPorTramite(@Param('tramiteId', ParseUUIDPipe) tramiteId: string) {
    return this.requisitoEntregadoService.listarPorTramite(tramiteId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar requisito entregado por ID' })
  buscarPorId(@Param('id', ParseUUIDPipe) id: string) {
    return this.requisitoEntregadoService.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar un requisito entregado',
    description:
      'Permite actualizar la observación y el estado de entrega del requisito.',
  })
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRequisitoEntregadoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.requisitoEntregadoService.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado del requisito entregado',
  })
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.requisitoEntregadoService.cambiarEstado(id, userId);
  }
}
