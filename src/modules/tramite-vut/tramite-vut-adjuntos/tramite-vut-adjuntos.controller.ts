import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
  ApiTags,
} from '@nestjs/swagger';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { CreateTramiteAdjuntoDto } from './dto/create-tramite-vut-adjunto.dto';
import { UpdateTramiteAdjuntoDto } from './dto/update-tramite-vut-adjunto.dto';
import { TramiteAdjuntoService } from './tramite-vut-adjuntos.service';

@ApiTags('Trámite VUT / Adjuntos')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tramite-vut/adjuntos')
export class TramiteAdjuntoController {
  constructor(private readonly service: TramiteAdjuntoService) {}

  @Post()
  @ApiOperation({
    summary: 'Subir un adjunto para un requisito de la atención VUT.',
  })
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
  crear(
    @Body() dto: CreateTramiteAdjuntoDto,
    @UploadedFile() archivo: Express.Multer.File,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.crear(dto, archivo, userId);
  }

  @Get('requisito/:requisitoId')
  @ApiOperation({ summary: 'Listar adjuntos de un requisito entregado.' })
  listar(@Param('requisitoId', ParseUUIDPipe) requisitoId: string) {
    return this.service.listarPorRequisito(requisitoId);
  }

  @Get(':id/descargar')
  @ApiOperation({ summary: 'Descargar un archivo adjunto.' })
  async descargar(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const archivo = await this.service.obtenerRutaDescarga(id);
    return res.download(archivo.ruta, archivo.nombre);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar metadatos de un adjunto.' })
  buscarPorId(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar la descripción del adjunto.' })
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTramiteAdjuntoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar un adjunto.' })
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.cambiarEstado(id, userId);
  }
}
