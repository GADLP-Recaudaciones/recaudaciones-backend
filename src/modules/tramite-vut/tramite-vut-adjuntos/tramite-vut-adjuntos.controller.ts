import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Query,
  Res,
  UploadedFiles,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiParam,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';

import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';

import { memoryStorage } from 'multer';

import type { Response } from 'express';

import { QueryTramiteAdjuntoDto } from './dto/query-tramite-adjunto.dto';
import { TramiteAdjuntoService } from './tramite-vut-adjuntos.service';
import { CreateTramiteAdjuntoDto } from './dto/create-tramite-vut-adjunto.dto';
import { UpdateTramiteAdjuntoDto } from './dto/update-tramite-vut-adjunto.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tramite-VUT / Adjuntos')
@ApiBearerAuth()
@Controller('tramite-adjuntos')
export class TramiteAdjuntoController {
  constructor(private readonly tramiteAdjuntoService: TramiteAdjuntoService) {}

  // CREAR Y SUBIR ARCHIVOS

  @Post()
  @ApiOperation({
    summary: 'Subir archivos adjuntos a un trámite',
    description:
      'Permite subir hasta 10 archivos simultáneamente. Cada archivo puede tener una descripción individual. El tamaño máximo permitido es de 10 MB por archivo.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Datos del trámite, archivos y descripciones individuales.',
    schema: {
      type: 'object',
      required: ['tramite_id', 'archivos', 'descripciones'],
      properties: {
        tramite_id: {
          type: 'string',
          format: 'uuid',
        },
        archivos: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
        },
        descripciones: {
          type: 'array',
          items: {
            type: 'string',
          },
          example: ['Documento de identidad', 'Comprobante de domicilio'],
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Archivos adjuntos registrados correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o archivos que superan el límite permitido.',
  })
  @ApiResponse({
    status: 404,
    description: 'No se encontró el trámite activo.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error al registrar los archivos adjuntos.',
  })
  @UseInterceptors(
    FilesInterceptor('archivos', 10, {
      storage: memoryStorage(),
      limits: {
        fileSize: 10 * 1024 * 1024,
        files: 10,
      },
    }),
  )
  crear(
    @Body() dto: CreateTramiteAdjuntoDto,
    @UploadedFiles() archivos: Express.Multer.File[],
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.tramiteAdjuntoService.crear(dto, archivos, userId);
  }

  // LISTAR ARCHIVOS DE UN TRÁMITE

  @Get('tramite/:idTramite')
  @ApiOperation({
    summary: 'Listar archivos adjuntos de un trámite',
    description:
      'Obtiene los archivos adjuntos de un trámite mediante paginación, búsqueda y filtros.',
  })
  @ApiParam({
    name: 'idTramite',
    description: 'Identificador UUID del trámite.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado paginado de archivos adjuntos.',
  })
  @ApiResponse({
    status: 400,
    description: 'Parámetros de consulta inválidos.',
  })
  listar(
    @Param('idTramite') idTramite: string,
    @Query() query: QueryTramiteAdjuntoDto,
  ) {
    return this.tramiteAdjuntoService.listar(idTramite, query);
  }

  // BUSCAR ADJUNTO POR ID

  @Get(':id')
  @ApiOperation({
    summary: 'Buscar un archivo adjunto por ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del archivo adjunto.',
  })
  @ApiResponse({
    status: 200,
    description: 'Archivo adjunto encontrado.',
  })
  @ApiResponse({
    status: 404,
    description: 'No se encontró el archivo adjunto.',
  })
  buscarPorId(@Param('id') id: string) {
    return this.tramiteAdjuntoService.buscarPorId(id);
  }

  // DESCARGAR ARCHIVO

  @Get(':id/descargar')
  @ApiOperation({
    summary: 'Descargar un archivo adjunto',
    description: 'Descarga el archivo físico asociado al registro del adjunto.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del archivo adjunto.',
  })
  @ApiResponse({
    status: 200,
    description: 'Archivo descargado correctamente.',
    content: {
      'application/octet-stream': {
        schema: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'No se encontró el archivo o no existe físicamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'La ruta del archivo no es válida.',
  })
  async descargar(@Param('id') id: string, @Res() res: Response) {
    const archivo = await this.tramiteAdjuntoService.obtenerRutaDescarga(id);

    return res.download(archivo.ruta, archivo.nombre);
  }

  // ACTUALIZAR DESCRIPCIÓN O REEMPLAZAR ARCHIVO

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar un archivo adjunto',
    description:
      'Permite modificar la descripción, reemplazar el archivo físico o realizar ambas operaciones. Solo se actualiza un adjunto por solicitud.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del archivo adjunto.',
  })
  @ApiBody({
    description: 'Descripción y/o nuevo archivo adjunto.',
    schema: {
      type: 'object',
      properties: {
        descripcion: {
          type: 'string',
          example: 'Documento de identidad actualizado',
        },
        archivo: {
          type: 'string',
          format: 'binary',
          description:
            'Nuevo archivo para reemplazar el archivo adjunto anterior.',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Archivo adjunto actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'No se proporcionaron datos válidos para actualizar.',
  })
  @ApiResponse({
    status: 404,
    description: 'No se encontró un archivo adjunto activo.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error al actualizar el archivo adjunto.',
  })
  @UseInterceptors(
    FileInterceptor('archivo', {
      storage: memoryStorage(),
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateTramiteAdjuntoDto,
    @UploadedFile() archivo: Express.Multer.File,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.tramiteAdjuntoService.actualizar(id, dto, userId, archivo);
  }

  // CAMBIAR ESTADO

  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Activar o inactivar un archivo adjunto',
    description:
      'Permite cambiar el estado de un archivo adjunto mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del archivo adjunto.',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado del archivo adjunto cambiado correctamente.',
  })
  @ApiResponse({
    status: 404,
    description: 'No se encontró el archivo adjunto.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.tramiteAdjuntoService.cambiarEstado(id, userId);
  }
}
