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

import { AlicuotaService } from './alicuota.service';
import { CreateAlicuotaDto } from './dto/create-alicuota.dto';
import { UpdateAlicuotaDto } from './dto/update-alicuota.dto';
import { QueryAlicuotaDto } from './dto/query-alicuota.dto';
import {
  AlicuotaCreateResponse,
  AlicuotaMessageResponse,
  AlicuotaResponse,
} from './interface/alicuota-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tributaria / Alícuota')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tributaria/alicuota')
export class AlicuotaController {
  constructor(private readonly alicuotaService: AlicuotaService) {}

  /*
  Nombre de la ruta: tributaria/alicuota
  Método HTTP: POST
  Descripción: Registra una nueva alícuota para un subtipo de trámite.
  Cuerpo de la solicitud (Body):
    - CreateAlicuotaDto: Datos de la alícuota a registrar.
  Respuestas posibles:
    - 201: Alícuota registrada correctamente.
    - 400: Datos inválidos.
    - 401: No autorizado.
    - 409: Ya existe una alícuota para ese parentesco y subtipo.
    - 500: Error interno del servidor.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Post()
  @ApiOperation({ summary: 'Registrar una alícuota' })
  @ApiResponse({ status: 201, description: 'Registrado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 409, description: 'Alícuota duplicada.' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor.' })
  async crear(
    @Body() dto: CreateAlicuotaDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<AlicuotaCreateResponse> {
    return this.alicuotaService.crear(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/alicuota
  Método HTTP: GET
  Descripción: Lista las alícuotas con filtros y paginación.
  Parámetros de consulta (Query):
    - QueryAlicuotaDto: Filtros y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 400: Parámetros inválidos.
    - 401: No autorizado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get()
  @ApiOperation({ summary: 'Listar alícuotas' })
  @ApiResponse({ status: 200, description: 'Listado obtenido.' })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async listar(
    @Query() query: QueryAlicuotaDto,
  ): Promise<PaginatedResponse<AlicuotaResponse>> {
    return this.alicuotaService.listar(query);
  }

  /*
  Nombre de la ruta: tributaria/alicuota/:id
  Método HTTP: GET
  Descripción: Consulta una alícuota mediante su UUID.
  Parámetros de ruta (Param):
    - id: Identificador UUID de la alícuota.
  Respuestas posibles:
    - 200: Alícuota encontrada correctamente.
    - 401: No autorizado.
    - 404: No se encontró la alícuota solicitada.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar alícuota por ID' })
  @ApiParam({ name: 'id', description: 'UUID de la alícuota' })
  @ApiResponse({ status: 200, description: 'Encontrada.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrada.' })
  async buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AlicuotaResponse> {
    return this.alicuotaService.buscarPorId(id);
  }

  /*
  Nombre de la ruta: tributaria/alicuota/:id
  Método HTTP: PATCH
  Descripción: Actualiza los datos de una alícuota existente.
  Parámetros de ruta (Param):
    - id: Identificador UUID de la alícuota.
  Cuerpo de la solicitud (Body):
    - UpdateAlicuotaDto: Campos a actualizar.
  Respuestas posibles:
    - 200: Alícuota actualizada correctamente.
    - 400: Datos inválidos o alícuota inactiva.
    - 401: No autorizado.
    - 404: No se encontró la alícuota solicitada.
    - 409: Alícuota duplicada.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar alícuota' })
  @ApiParam({ name: 'id', description: 'UUID de la alícuota' })
  @ApiResponse({ status: 200, description: 'Actualizada.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrada.' })
  @ApiResponse({ status: 409, description: 'Alícuota duplicada.' })
  async actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAlicuotaDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<AlicuotaMessageResponse> {
    return this.alicuotaService.actualizar(id, dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/alicuota/:id/estado
  Método HTTP: PATCH
  Descripción: Activa o inactiva una alícuota alternando su estado.
  Parámetros de ruta (Param):
    - id: Identificador UUID de la alícuota.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 401: No autorizado.
    - 404: No se encontró la alícuota solicitada.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar alícuota' })
  @ApiParam({ name: 'id', description: 'UUID de la alícuota' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrada.' })
  async cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<AlicuotaMessageResponse> {
    return this.alicuotaService.cambiarEstado(id, idUsuario);
  }
}