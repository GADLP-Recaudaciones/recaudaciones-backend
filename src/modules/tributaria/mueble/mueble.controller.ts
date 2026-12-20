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
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { MuebleService } from './mueble.service';
import { CreateMuebleDto } from './dto/create-mueble.dto';
import { UpdateMuebleDto } from './dto/update-mueble.dto';
import { QueryMuebleDto } from './dto/query-mueble.dto';
import {
  MuebleCreateResponse,
  MuebleMessageResponse,
  MuebleResponse,
} from './interface/mueble-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tributaria / Mueble')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tributaria/mueble')
export class MuebleController {
  constructor(private readonly muebleService: MuebleService) {}

  /*
  Nombre de la ruta: tributaria/mueble
  Método HTTP: POST
  Descripción: Registra un nuevo mueble.
  Cuerpo de la solicitud (Body):
    - CreateMuebleDto: Datos del mueble a registrar.
  Respuestas posibles:
    - 201: Mueble registrado correctamente.
    - 400: Datos inválidos.
    - 401: No autorizado.
    - 409: Mueble duplicado (misma placa).
    - 500: Error interno del servidor.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Post()
  @ApiOperation({ summary: 'Registrar un mueble' })
  @ApiResponse({ status: 201, description: 'Registrado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 409, description: 'Mueble duplicado.' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor.' })
  async crear(
    @Body() dto: CreateMuebleDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<MuebleCreateResponse> {
    return this.muebleService.crear(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/mueble
  Método HTTP: GET
  Descripción: Lista los muebles con filtros y paginación.
  Parámetros de consulta (Query):
    - QueryMuebleDto: Filtros y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 400: Parámetros inválidos.
    - 401: No autorizado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get()
  @ApiOperation({ summary: 'Listar muebles' })
  @ApiResponse({ status: 200, description: 'Listado obtenido.' })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async listar(
    @Query() query: QueryMuebleDto,
  ): Promise<PaginatedResponse<MuebleResponse>> {
    return this.muebleService.listar(query);
  }

  /*
  Nombre de la ruta: tributaria/mueble/:id
  Método HTTP: GET
  Descripción: Consulta un mueble mediante su UUID.
  Parámetros de ruta (Param):
    - id: Identificador UUID del mueble.
  Respuestas posibles:
    - 200: Mueble encontrado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el mueble solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  /*
  Nombre de la ruta: tributaria/mueble/siguiente-codigo-otros
  Método HTTP: GET
  Descripción: Devuelve el siguiente código correlativo con prefijo OTR-.
  Respuestas posibles:
    - 200: Código generado correctamente.
    - 401: No autorizado.
  Fecha de creación: 2026-12-17
  */
  @Get('siguiente-codigo-otros')
  @ApiOperation({ summary: 'Obtener siguiente código OTR-' })
  @ApiResponse({ status: 200, description: 'Código generado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async siguienteCodigoOtros(): Promise<{ codigo: string }> {
    return this.muebleService.obtenerSiguienteCodigoOtros();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar mueble por ID' })
  @ApiParam({ name: 'id', description: 'UUID del mueble' })
  @ApiResponse({ status: 200, description: 'Encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MuebleResponse> {
    return this.muebleService.buscarPorId(id);
  }

  /*
  Nombre de la ruta: tributaria/mueble/:id
  Método HTTP: PATCH
  Descripción: Actualiza los datos de un mueble existente.
  Parámetros de ruta (Param):
    - id: Identificador UUID del mueble.
  Cuerpo de la solicitud (Body):
    - UpdateMuebleDto: Campos a actualizar.
  Respuestas posibles:
    - 200: Mueble actualizado correctamente.
    - 400: Datos inválidos o mueble inactivo.
    - 401: No autorizado.
    - 404: No se encontró el mueble solicitado.
    - 409: Mueble duplicado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar mueble' })
  @ApiParam({ name: 'id', description: 'UUID del mueble' })
  @ApiResponse({ status: 200, description: 'Actualizado.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  @ApiResponse({ status: 409, description: 'Mueble duplicado.' })
  async actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMuebleDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<MuebleMessageResponse> {
    return this.muebleService.actualizar(id, dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/mueble/:id/estado
  Método HTTP: PATCH
  Descripción: Activa o inactiva un mueble alternando su estado.
  Parámetros de ruta (Param):
    - id: Identificador UUID del mueble.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el mueble solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar mueble' })
  @ApiParam({ name: 'id', description: 'UUID del mueble' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<MuebleMessageResponse> {
    return this.muebleService.cambiarEstado(id, idUsuario);
  }
}