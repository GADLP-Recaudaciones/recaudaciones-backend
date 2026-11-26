import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Response } from 'express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { TributarioAdjuntoService } from './tributario-adjunto.service';
import { CreateTributarioAdjuntoDto } from './dto/create-tributario-adjunto.dto';
import { UpdateTributarioAdjuntoDto } from './dto/update-tributario-adjunto.dto';
import { QueryTributarioAdjuntoDto } from './dto/query-tributario-adjunto.dto';
import {
  TributarioAdjuntoCreateResponse,
  TributarioAdjuntoMessageResponse,
  TributarioAdjuntoResponse,
} from './interface/tributario-adjunto-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { UploadTributarioAdjuntoDto } from './dto/upload-tributario-adjunto.dto';

@ApiTags('Tributaria / Adjunto')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tributaria/tributario-adjunto')
export class TributarioAdjuntoController {
  constructor(private readonly adjuntoService: TributarioAdjuntoService) {}

  @Post('subir')
  @ApiOperation({ summary: 'Subir un archivo para un requisito tributario' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['requisito_entregado_id', 'archivo'],
      properties: {
        requisito_entregado_id: { type: 'string', format: 'uuid' },
        descripcion: { type: 'string' },
        archivo: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('archivo', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  subirArchivo(
    @Body() dto: UploadTributarioAdjuntoDto,
    @UploadedFile() archivo: Express.Multer.File,
    @IdUsuarioAutenticado() idUsuario: string,
  ) {
    return this.adjuntoService.subirArchivo(dto, archivo, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/tributario-adjunto
  Método HTTP: POST
  Descripción: Registra un nuevo adjunto asociado a una transmisión.
  Cuerpo de la solicitud (Body):
    - CreateTributarioAdjuntoDto: Datos del adjunto a registrar.
  Respuestas posibles:
    - 201: Adjunto registrado correctamente.
    - 400: Datos inválidos o transmisión inexistente.
    - 401: No autorizado.
    - 500: Error interno del servidor.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Post()
  @ApiOperation({ summary: 'Registrar un adjunto' })
  @ApiResponse({ status: 201, description: 'Registrado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor.' })
  async crear(
    @Body() dto: CreateTributarioAdjuntoDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<TributarioAdjuntoCreateResponse> {
    return this.adjuntoService.crear(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/tributario-adjunto
  Método HTTP: GET
  Descripción: Lista los adjuntos con filtros y paginación.
  Parámetros de consulta (Query):
    - QueryTributarioAdjuntoDto: Filtros y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 400: Parámetros inválidos.
    - 401: No autorizado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get()
  @ApiOperation({ summary: 'Listar adjuntos' })
  @ApiResponse({ status: 200, description: 'Listado obtenido.' })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async listar(
    @Query() query: QueryTributarioAdjuntoDto,
  ): Promise<PaginatedResponse<TributarioAdjuntoResponse>> {
    return this.adjuntoService.listar(query);
  }

  /*
  Nombre de la ruta: tributaria/tributario-adjunto/:id
  Método HTTP: GET
  Descripción: Consulta un adjunto mediante su UUID.
  Parámetros de ruta (Param):
    - id: Identificador UUID del adjunto.
  Respuestas posibles:
    - 200: Adjunto encontrado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el adjunto solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar adjunto por ID' })
  @ApiParam({ name: 'id', description: 'UUID del adjunto' })
  @ApiResponse({ status: 200, description: 'Encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TributarioAdjuntoResponse> {
    return this.adjuntoService.buscarPorId(id);
  }

  @Get(':id/descargar')
  @ApiOperation({ summary: 'Descargar un archivo adjunto tributario' })
  async descargar(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const archivo = await this.adjuntoService.obtenerRutaDescarga(id);
    return res.download(archivo.ruta, archivo.nombre);
  }

  /*
  Nombre de la ruta: tributaria/tributario-adjunto/:id
  Método HTTP: PATCH
  Descripción: Actualiza los datos de un adjunto existente.
  Parámetros de ruta (Param):
    - id: Identificador UUID del adjunto.
  Cuerpo de la solicitud (Body):
    - UpdateTributarioAdjuntoDto: Campos a actualizar.
  Respuestas posibles:
    - 200: Adjunto actualizado correctamente.
    - 400: Datos inválidos o adjunto inactivo.
    - 401: No autorizado.
    - 404: No se encontró el adjunto solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar adjunto' })
  @ApiParam({ name: 'id', description: 'UUID del adjunto' })
  @ApiResponse({ status: 200, description: 'Actualizado.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTributarioAdjuntoDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<TributarioAdjuntoMessageResponse> {
    return this.adjuntoService.actualizar(id, dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/tributario-adjunto/:id/estado
  Método HTTP: PATCH
  Descripción: Activa o inactiva un adjunto alternando su estado.
  Parámetros de ruta (Param):
    - id: Identificador UUID del adjunto.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el adjunto solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar adjunto' })
  @ApiParam({ name: 'id', description: 'UUID del adjunto' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<TributarioAdjuntoMessageResponse> {
    return this.adjuntoService.cambiarEstado(id, idUsuario);
  }
}
