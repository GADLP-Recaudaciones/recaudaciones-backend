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
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { TramitePersonaService } from './tramite-persona.service';
import { CreateTramitePersonaDto } from './dto/create-tramite-persona.dto';
import { UpdateTramitePersonaDto } from './dto/update-tramite-persona.dto';
import { QueryTramitePersonaDto } from './dto/query-tramite-persona.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Trámite / Personas')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tramites/:tramiteId/personas')
export class TramitePersonaController {
  constructor(private readonly service: TramitePersonaService) {}

  @Post()
  @ApiOperation({
    summary: 'Registrar persona vinculada al trámite',
    description:
      'Registra una persona natural o jurídica vinculada al trámite, indicando si es titular (titular=true) o no titular.',
  })
  @ApiParam({ name: 'tramiteId', description: 'UUID del trámite.' })
  @ApiResponse({ status: 201, description: 'Registro creado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 404, description: 'Trámite o persona no encontrada.' })
  @ApiResponse({
    status: 409,
    description: 'Ya existe un titular activo para el trámite.',
  })
  crear(
    @Param('tramiteId', ParseUUIDPipe) tramiteId: string,
    @Body() dto: CreateTramitePersonaDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.crear(tramiteId, dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar personas vinculadas al trámite' })
  @ApiParam({ name: 'tramiteId', description: 'UUID del trámite.' })
  @ApiOkResponse({ description: 'Listado paginado de personas del trámite.' })
  listar(
    @Param('tramiteId', ParseUUIDPipe) tramiteId: string,
    @Query() query: QueryTramitePersonaDto,
  ) {
    return this.service.listar(tramiteId, query);
  }

  @Get('titular')
  @ApiOperation({
    summary: 'Obtener el titular activo del trámite',
    description:
      'Devuelve el registro cuyo titular=true está activo, o null si el trámite aún no tiene titular.',
  })
  @ApiParam({ name: 'tramiteId', description: 'UUID del trámite.' })
  obtenerTitular(@Param('tramiteId', ParseUUIDPipe) tramiteId: string) {
    return this.service.obtenerTitular(tramiteId);
  }

  @Get('resumen')
  @ApiOperation({
    summary: 'Resumen de personas vinculadas al trámite',
    description:
      'Devuelve titular, representantes (no titulares) y total de personas activas.',
  })
  @ApiParam({ name: 'tramiteId', description: 'UUID del trámite.' })
  obtenerResumen(@Param('tramiteId', ParseUUIDPipe) tramiteId: string) {
    return this.service.obtenerResumen(tramiteId);
  }

  @Get('validar')
  @ApiOperation({
    summary: 'Validar personas mínimas del trámite',
    description:
      'Indica si el trámite ya tiene titular activo. Usado por el wizard para bloquear pasos.',
  })
  @ApiParam({ name: 'tramiteId', description: 'UUID del trámite.' })
  validar(@Param('tramiteId', ParseUUIDPipe) tramiteId: string) {
    return this.service.validar(tramiteId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener persona vinculada por ID' })
  @ApiParam({ name: 'tramiteId', description: 'UUID del trámite.' })
  @ApiParam({ name: 'id', description: 'UUID del registro tramite_persona.' })
  @ApiResponse({ status: 200, description: 'Registro encontrado.' })
  @ApiResponse({ status: 404, description: 'Registro no encontrado.' })
  buscarPorId(
    @Param('tramiteId', ParseUUIDPipe) tramiteId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.buscarPorId(tramiteId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar persona vinculada al trámite' })
  @ApiParam({ name: 'tramiteId', description: 'UUID del trámite.' })
  @ApiParam({ name: 'id', description: 'UUID del registro tramite_persona.' })
  @ApiResponse({ status: 200, description: 'Registro actualizado.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 409, description: 'Conflicto con titular único.' })
  actualizar(
    @Param('tramiteId', ParseUUIDPipe) tramiteId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTramitePersonaDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.actualizar(tramiteId, id, dto, userId);
  }

  @Patch(':id/titular')
  @ApiOperation({
    summary: 'Designar esta persona como titular',
    description:
      'Marca titular=true a esta persona y titular=false al titular anterior, en una sola transacción.',
  })
  @ApiParam({ name: 'tramiteId', description: 'UUID del trámite.' })
  @ApiParam({ name: 'id', description: 'UUID del registro tramite_persona.' })
  @ApiResponse({ status: 200, description: 'Titular actualizado correctamente.' })
  @ApiResponse({
    status: 409,
    description: 'El registro está inactivo.',
  })
  establecerTitular(
    @Param('tramiteId', ParseUUIDPipe) tramiteId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.establecerTitular(tramiteId, id, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({ summary: 'Cambiar estado del registro' })
  @ApiParam({ name: 'tramiteId', description: 'UUID del trámite.' })
  @ApiParam({ name: 'id', description: 'UUID del registro tramite_persona.' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  cambiarEstado(
    @Param('tramiteId', ParseUUIDPipe) tramiteId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.cambiarEstado(tramiteId, id, userId);
  }
}