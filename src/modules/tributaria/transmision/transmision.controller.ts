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
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { TransmisionService } from './transmision.service';
import { CreateTransmisionDto } from './dto/create-transmision.dto';
import { UpdateTransmisionDto } from './dto/update-transmision.dto';
import { QueryTransmisionDto } from './dto/query-transmision.dto';
import {
  TransmisionCreateResponse,
  TransmisionMessageResponse,
  TransmisionResponse,
} from './interface/transmision-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { ActualizarPasoTransmisionDto } from './dto/actualizar-paso-transmision.dto';
import { IniciarAtencionTributariaDto } from './dto/iniciar-atencion-tributaria.dto';
import { AtencionTributariaCreateResponse } from './interface/transmision-response.interface';
import type { Response } from 'express';
import { JwtAuthGuard } from 'src/modules/auth/guards/jwt-auth.guard';
import { VerificacionFormularioResponse } from './interface/transmision-verificacion.interface';
import { Public } from 'src/modules/auth/guards/public.decorator';

@ApiTags('Tributaria / Transmisión')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('tributaria/transmision')
export class TransmisionController {
  constructor(private readonly transmisionService: TransmisionService) {}

  @Post('iniciar')
  @ApiOperation({
    summary: 'Iniciar atención Tributaria',
    description:
      'Crea el trámite y su liquidación borrador en una sola transacción. También inicializa los requisitos tributarios pendientes.',
  })
  @ApiResponse({ status: 201, description: 'Atención Tributaria iniciada.' })
  @ApiResponse({
    status: 400,
    description: 'Tipo, subtipo o persona inválidos.',
  })
  async iniciarAtencion(
    @Body() dto: IniciarAtencionTributariaDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<AtencionTributariaCreateResponse> {
    return this.transmisionService.iniciarAtencion(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/transmision
  Método HTTP: POST
  Descripción: Registra una nueva transmisión.
  Cuerpo de la solicitud (Body):
    - CreateTransmisionDto: Datos de la transmisión a registrar.
  Respuestas posibles:
    - 201: Transmisión registrada correctamente.
    - 400: Datos inválidos (bien único, referencias inexistentes).
    - 401: No autorizado.
    - 409: Ya existe transmisión para ese trámite.
    - 500: Error interno del servidor.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Post()
  @ApiOperation({ summary: 'Registrar una transmisión' })
  @ApiResponse({ status: 201, description: 'Registrado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 409, description: 'Transmisión duplicada.' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor.' })
  async crear(
    @Body() dto: CreateTransmisionDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<TransmisionCreateResponse> {
    return this.transmisionService.crear(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/transmision
  Método HTTP: GET
  Descripción: Lista las transmisiones con filtros y paginación.
  Parámetros de consulta (Query):
    - QueryTransmisionDto: Filtros y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 400: Parámetros inválidos.
    - 401: No autorizado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get()
  @ApiOperation({ summary: 'Listar transmisiones' })
  @ApiResponse({ status: 200, description: 'Listado obtenido.' })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async listar(
    @Query() query: QueryTransmisionDto,
  ): Promise<PaginatedResponse<TransmisionResponse>> {
    return this.transmisionService.listar(query);
  }

  /*
  Nombre de la ruta: tributaria/transmision/:id
  Método HTTP: GET
  Descripción: Consulta una transmisión mediante su UUID.
  Parámetros de ruta (Param):
    - id: Identificador UUID de la transmisión.
  Respuestas posibles:
    - 200: Transmisión encontrada correctamente.
    - 401: No autorizado.
    - 404: No se encontró la transmisión solicitada.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar transmisión por ID' })
  @ApiParam({ name: 'id', description: 'UUID de la transmisión' })
  @ApiResponse({ status: 200, description: 'Encontrada.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrada.' })
  async buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TransmisionResponse> {
    return this.transmisionService.buscarPorId(id);
  }

  @Public()
  @Get('verificacion/:idTransmision')
  @ApiOperation({
    summary: 'Verificar formulario de trámite (público)',
    description:
      'Endpoint público sin autenticación. Devuelve los datos básicos del formulario de liquidación asociado a una transmisión.',
  })
  @ApiParam({
    name: 'idTransmision',
    description: 'UUID de la transmisión',
  })
  @ApiResponse({ status: 200, description: 'Formulario verificado.' })
  @ApiResponse({ status: 400, description: 'UUID inválido.' })
  @ApiResponse({ status: 404, description: 'No existe el formulario.' })
  async verificarFormulario(
    @Param('idTransmision', ParseUUIDPipe) idTransmision: string,
  ): Promise<VerificacionFormularioResponse> {
    return this.transmisionService.verificarFormulario(idTransmision);
  }

  @Public()
  @Get('verificacion/:idTransmision/formulario')
  @ApiOperation({
    summary: 'Formulario de trámite en modo verificación (público)',
    description:
      'Endpoint público sin autenticación. Devuelve el HTML del formulario 01/02 sin QR, firma ni pie.',
  })
  @ApiParam({
    name: 'idTransmision',
    description: 'UUID de la transmisión',
  })
  @ApiResponse({ status: 200, description: 'Formulario generado.' })
  @ApiResponse({ status: 400, description: 'UUID inválido.' })
  @ApiResponse({ status: 404, description: 'No existe el formulario.' })
  async generarFormularioVerificacion(
    @Param('idTransmision', ParseUUIDPipe) idTransmision: string,
  ): Promise<{ html: string }> {
    return this.transmisionService.generarFormularioVerificacion(
      idTransmision,
    );
  }
  /*
  Nombre de la ruta: tributaria/transmision/:id
  Método HTTP: PATCH
  Descripción: Actualiza los datos de una transmisión existente.
  Parámetros de ruta (Param):
    - id: Identificador UUID de la transmisión.
  Cuerpo de la solicitud (Body):
    - UpdateTransmisionDto: Campos a actualizar.
  Respuestas posibles:
    - 200: Transmisión actualizada correctamente.
    - 400: Datos inválidos o transmisión inactiva.
    - 401: No autorizado.
    - 404: No se encontró la transmisión solicitada.
    - 409: Transmisión duplicada.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar transmisión' })
  @ApiParam({ name: 'id', description: 'UUID de la transmisión' })
  @ApiResponse({ status: 200, description: 'Actualizada.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrada.' })
  @ApiResponse({ status: 409, description: 'Transmisión duplicada.' })
  async actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTransmisionDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<TransmisionMessageResponse> {
    return this.transmisionService.actualizar(id, dto, idUsuario);
  }

  @Patch(':id/progreso')
  @ApiOperation({ summary: 'Guardar el paso actual de la atención tributaria' })
  async actualizarProgreso(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarPasoTransmisionDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<TransmisionResponse> {
    return this.transmisionService.actualizarProgreso(
      id,
      dto.estado_tramite,
      idUsuario,
    );
  }

  /*
  Nombre de la ruta: tributaria/transmision/:id/estado
  Método HTTP: PATCH
  Descripción: Activa o inactiva una transmisión alternando su estado.
  Parámetros de ruta (Param):
    - id: Identificador UUID de la transmisión.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 401: No autorizado.
    - 404: No se encontró la transmisión solicitada.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar transmisión' })
  @ApiParam({ name: 'id', description: 'UUID de la transmisión' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrada.' })
  async cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<TransmisionMessageResponse> {
    return this.transmisionService.cambiarEstado(id, idUsuario);
  }
}
