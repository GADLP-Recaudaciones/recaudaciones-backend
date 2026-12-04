import {
  Controller,
  Get,
  Body,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UseGuards,
  Query,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { AtencionLiquidacionService } from './atencion-liquidacion.service';
import { GenerarLiquidacionAtencionDto } from './dto/generar-liquidacion-atencion.dto';

@ApiTags('Trámite VUT / Liquidación de atención')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('ingresos-tramite/:ingresoId/liquidacion')
export class AtencionLiquidacionController {
  constructor(private readonly service: AtencionLiquidacionService) {}
  @Post()
  @ApiOperation({
    summary: 'Generar la liquidación del ingreso con la tarifa vigente.',
  })
  generar(
    @Param('ingresoId', ParseUUIDPipe) ingresoId: string,
    @Body() dto: GenerarLiquidacionAtencionDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.generar(ingresoId, dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Consultar la liquidación del ingreso VUT.' })
  obtener(@Param('ingresoId', ParseUUIDPipe) ingresoId: string) {
    return this.service.obtenerPorIngreso(ingresoId);
  }

  @Get('conceptos')
  @ApiOperation({
    summary:
      'Listar aranceles con tarifa vigente para agregar a la liquidación.',
  })
  listarConceptos(
    @Param('ingresoId') ingresoId: string,
    @Query('grupo') grupo?: string,
  ) {
    return this.service.listarConceptosVigentes(ingresoId, grupo);
  }

  @Get('impresion')
  @ApiOperation({ summary: 'Generar la hoja de impresión de la liquidación.' })
  async imprimir(
    @Param('ingresoId', ParseUUIDPipe) ingresoId: string,
    @Res() response: Response,
  ) {
    const documento = await this.service.generarDocumentoImpresion(ingresoId);
    response
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .setHeader(
        'Content-Disposition',
        `inline; filename="liquidacion-${documento.numero}.html"`,
      )
      .send(documento.html);
  }
}
