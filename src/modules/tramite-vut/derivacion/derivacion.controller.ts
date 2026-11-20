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

import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';

import { DerivacionService } from './derivacion.service';
import { CreateDerivacionDto } from './dto/create-derivacion.dto';
import { RecibirDerivacionDto } from './dto/recibir-derivacion.dto';
import { CambiarEstadoDerivacionDto } from './dto/cambiar-estado-derivacion.dto';
import { QueryDerivacionDto } from './dto/query-derivacion.dto';
import { AuthGuard } from '@nestjs/passport';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tramite-VUT / Derivaciones')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('derivaciones')
export class DerivacionController {
  constructor(private readonly derivacionService: DerivacionService) {}

  /**
   * Registrar una nueva derivación.
   */
  @Post()
  @ApiOperation({
    summary: 'Registrar una derivación',
    description:
      'Registra una derivación asociada a un trámite y una unidad organizacional de destino.',
  })
  @ApiBody({ type: CreateDerivacionDto })
  @ApiResponse({
    status: 201,
    description: 'Derivación registrada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe el trámite o la unidad organizacional indicada.',
  })
  @ApiResponse({
    status: 409,
    description: 'La derivación ya existe o existe un conflicto.',
  })
  crear(
    @Body() dto: CreateDerivacionDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.derivacionService.crear(dto, userId);
  }

  /**
   * Listar derivaciones con filtros y paginación.
   */
  @Get()
  @ApiOperation({
    summary: 'Listar derivaciones',
    description:
      'Obtiene las derivaciones registradas aplicando filtros y paginación.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de derivaciones obtenido correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Parámetros de consulta inválidos.',
  })
  listar(@Query() query: QueryDerivacionDto) {
    return this.derivacionService.listar(query);
  }

  /**
   * Buscar derivaciones asociadas a un trámite.
   */
  @Get('tramite/:tramiteId')
  @ApiOperation({
    summary: 'Buscar derivaciones por trámite',
    description:
      'Obtiene todas las derivaciones asociadas al identificador de un trámite.',
  })
  @ApiParam({
    name: 'tramiteId',
    description: 'Identificador UUID del trámite.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Derivaciones del trámite obtenidas correctamente.',
  })
  @ApiResponse({
    status: 404,
    description: 'No se encontraron derivaciones para el trámite indicado.',
  })
  buscarPorTramite(@Param('tramiteId') tramiteId: string) {
    return this.derivacionService.buscarPorTramite(tramiteId);
  }

  /**
   * Buscar una derivación por ID.
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Buscar derivación por ID',
    description: 'Obtiene el detalle de una derivación mediante su UUID.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la derivación.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Derivación encontrada correctamente.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe una derivación con ese ID.',
  })
  buscarPorId(@Param('id') id: string) {
    return this.derivacionService.buscarPorId(id);
  }

  /**
   * Recibir una derivación.
   */
  @Patch(':id/recibir')
  @ApiOperation({
    summary: 'Recibir una derivación',
    description:
      'Registra la recepción de una derivación, incluyendo quién la recibió y una observación.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la derivación.',
  })
  @ApiBody({ type: RecibirDerivacionDto })
  @ApiResponse({
    status: 200,
    description: 'Derivación recibida correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'No es posible recibir la derivación.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe la derivación indicada.',
  })
  recibir(
    @Param('id') id: string,
    @Body() dto: RecibirDerivacionDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.derivacionService.recibir(id, dto, userId);
  }

  /**
   * Cambiar estado de derivación.
   */
  @Patch(':id/estado-derivacion')
  @ApiOperation({
    summary: 'Cambiar estado de derivación',
    description:
      'Actualiza el estado de derivación y permite registrar una observación.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la derivación.',
  })
  @ApiBody({ type: CambiarEstadoDerivacionDto })
  @ApiResponse({
    status: 200,
    description: 'Estado de derivación actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Estado o datos proporcionados inválidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe la derivación indicada.',
  })
  cambiarEstadoDerivacion(
    @Param('id') id: string,
    @Body() dto: CambiarEstadoDerivacionDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.derivacionService.cambiarEstadoDerivacion(id, dto, userId);
  }

  /**
   * Cambiar estado general de una derivación.
   */
  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado general de una derivación',
    description:
      'Activa o desactiva una derivación según las reglas del servicio.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la derivación.',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado de la derivación cambiado correctamente.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe la derivación indicada.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.derivacionService.cambiarEstado(id, userId);
  }
}
