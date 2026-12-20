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
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { CalculoTributarioService } from './calculo-tributario.service';
import { CreateCalculoTributarioDto } from './dto/create-calculo-tributario.dto';
import { UpdateCalculoTributarioDto } from './dto/update-calculo-tributario.dto';
import { QueryCalculoTributarioDto } from './dto/query-calculo-tributario.dto';
import {
  CalculoTributarioPreviewResponse,
  CalculoTributarioCreateResponse,
  CalculoTributarioMessageResponse,
  CalculoTributarioResponse,
  SimulacionCalculoTributarioResponse,
} from './interface/calculo-tributario-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { CalcularCalculoTributarioDto } from './dto/calcular-calculo-tributario.dto';
import { SimularCalculoTributarioDto } from './dto/simular-calculo-tributario.dto';
import type { Response } from 'express';

@ApiTags('Tributaria / Cálculo Tributario')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tributaria/calculo-tributario')
export class CalculoTributarioController {
  constructor(
    private readonly calculoTributarioService: CalculoTributarioService,
  ) {}

  @Post('previsualizar')
  @ApiOperation({
    summary: 'Previsualizar una liquidación tributaria sin guardarla',
  })
  @ApiResponse({
    status: 201,
    description: 'Vista previa calculada sin modificar registros.',
  })
  @ApiResponse({
    status: 400,
    description: 'Faltan datos o UFV para calcular.',
  })
  async previsualizar(
    @Body() dto: CalcularCalculoTributarioDto,
  ): Promise<CalculoTributarioPreviewResponse> {
    return this.calculoTributarioService.previsualizar(dto);
  }

  @Get('simular')
  @ApiOperation({
    summary: 'Simular el impuesto sin registrar transmisión ni liquidación',
  })
  @ApiResponse({
    status: 200,
    description: 'Simulación calculada sin modificar registros.',
  })
  async simular(
    @Query() dto: SimularCalculoTributarioDto,
  ): Promise<SimulacionCalculoTributarioResponse> {
    return this.calculoTributarioService.simular(dto);
  }

  @Post('calcular')
  @ApiOperation({ summary: 'Calcular y guardar la liquidación tributaria' })
  @ApiResponse({ status: 201, description: 'Cálculo generado.' })
  @ApiResponse({
    status: 400,
    description: 'Faltan datos o UFV para calcular.',
  })
  async calcular(
    @Body() dto: CalcularCalculoTributarioDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<CalculoTributarioResponse> {
    return this.calculoTributarioService.calcular(dto, idUsuario);
  }

  @Get(':transmisionId/impresion')
  @ApiOperation({
    summary: 'Generar la proforma en PDF de una liquidación tributaria',
  })
  @ApiParam({
    name: 'transmisionId',
    description: 'UUID de la liquidación tributaria',
  })
  async imprimirLiquidacion(
    @Param('transmisionId', ParseUUIDPipe) transmisionId: string,
    @Res() response: Response,
    @IdUsuarioAutenticado() idUsuario: string,
  ) {
    const { numero, buffer } =
      await this.calculoTributarioService.generarPdfProforma(
        transmisionId,
        idUsuario,
      );

    response
      .setHeader('Content-Type', 'application/pdf')
      .setHeader(
        'Content-Disposition',
        `inline; filename="proforma-${numero}.pdf"`,
      )
      .send(buffer);
  }

  @Get(':transmisionId/formulario')
  @ApiOperation({
    summary: 'Generar formulario tributario A4 después de confirmar el pago',
  })
  @ApiParam({
    name: 'transmisionId',
    description: 'UUID de la transmisión tributaria',
  })
  @ApiResponse({
    status: 200,
    description: 'Formulario A4 listo para imprimir.',
  })
  @ApiResponse({
    status: 400,
    description: 'El pago todavía no está confirmado como PAGADO.',
  })
  async imprimirFormulario(
    @Param('transmisionId', ParseUUIDPipe) transmisionId: string,
    @Query('verificacion') verificacion?: string,
  ): Promise<{ html: string }> {
    const esVerificacion = verificacion === '1' || verificacion === 'true';
    return {
      html: await this.calculoTributarioService.generarFormularioDeclaracion(
        transmisionId,
        esVerificacion,
      ),
    };
  }

  @Get(':transmisionId/formulario-puntos')
  @ApiOperation({ summary: 'Consultar el diseño PDF original por coordenadas' })
  @ApiProduces('application/pdf')
  async imprimirFormularioPuntos(
    @Param('transmisionId', ParseUUIDPipe) transmisionId: string,
    @Res() res: Response,
  ) {
    const buffer = await this.calculoTributarioService.generarFormularioDeclaracionPuntos(transmisionId);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="formulario-puntos-${transmisionId}.pdf"`,
      'Content-Length': buffer.length,
      'Cache-Control': 'no-store',
    });
    return res.end(buffer);
  }

  @Get(':transmisionId/formulario-declaracion')
  @ApiOperation({
    summary: 'Leer el formulario tributario PDF guardado',
  })
  @ApiParam({
    name: 'transmisionId',
    description: 'UUID de la transmisión tributaria',
  })
  @ApiProduces('application/pdf')
  async generarFormularioDeclaracionPdf(
    @Param('transmisionId', ParseUUIDPipe) transmisionId: string,
    @Res() res: Response,
  ) {
    const pdf =
      await this.calculoTributarioService.generarFormularioDeclaracionPdf(
        transmisionId,
      );

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="formulario-${transmisionId}.pdf"`,
      'Content-Length': pdf.length,
      'Cache-Control': 'no-store',
    });

    return res.end(pdf);
  }

  @Post(':transmisionId/formulario-declaracion')
  @ApiOperation({ summary: 'Generar y guardar el formulario tributario PDF' })
  @ApiProduces('application/pdf')
  async guardarFormularioDeclaracionPdf(
    @Param('transmisionId', ParseUUIDPipe) transmisionId: string,
    @IdUsuarioAutenticado() idUsuario: string,
    @Res() res: Response,
  ) {
    const pdf = await this.calculoTributarioService.guardarFormularioDeclaracionPdf(
      transmisionId,
      idUsuario,
    );
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="formulario-${transmisionId}.pdf"`,
      'Content-Length': pdf.length,
      'Cache-Control': 'no-store',
    });
    return res.end(pdf);
  }

  /*
  Nombre de la ruta: tributaria/calculo-tributario
  Método HTTP: POST
  Descripción: Registra un nuevo cálculo tributario (versionado).
  Cuerpo de la solicitud (Body):
    - CreateCalculoTributarioDto: Datos del cálculo a registrar.
  Respuestas posibles:
    - 201: Cálculo registrado correctamente.
    - 400: Datos inválidos o referencias inexistentes.
    - 401: No autorizado.
    - 500: Error interno del servidor.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Post()
  @ApiOperation({ summary: 'Registrar un cálculo tributario' })
  @ApiResponse({ status: 201, description: 'Registrado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor.' })
  async crear(
    @Body() dto: CreateCalculoTributarioDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<CalculoTributarioCreateResponse> {
    return this.calculoTributarioService.crear(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/calculo-tributario
  Método HTTP: GET
  Descripción: Lista los cálculos tributarios con filtros y paginación.
  Parámetros de consulta (Query):
    - QueryCalculoTributarioDto: Filtros y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 400: Parámetros inválidos.
    - 401: No autorizado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get()
  @ApiOperation({ summary: 'Listar cálculos tributarios' })
  @ApiResponse({ status: 200, description: 'Listado obtenido.' })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async listar(
    @Query() query: QueryCalculoTributarioDto,
  ): Promise<PaginatedResponse<CalculoTributarioResponse>> {
    return this.calculoTributarioService.listar(query);
  }

  /*
  Nombre de la ruta: tributaria/calculo-tributario/:id
  Método HTTP: GET
  Descripción: Consulta un cálculo tributario mediante su UUID.
  Parámetros de ruta (Param):
    - id: Identificador UUID del cálculo.
  Respuestas posibles:
    - 200: Cálculo encontrado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el cálculo solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar cálculo tributario por ID' })
  @ApiParam({ name: 'id', description: 'UUID del cálculo tributario' })
  @ApiResponse({ status: 200, description: 'Encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CalculoTributarioResponse> {
    return this.calculoTributarioService.buscarPorId(id);
  }

  /*
  Nombre de la ruta: tributaria/calculo-tributario/:id
  Método HTTP: PATCH
  Descripción: Actualiza un cálculo tributario (solo `vigente` y `observaciones`).
  Parámetros de ruta (Param):
    - id: Identificador UUID del cálculo.
  Cuerpo de la solicitud (Body):
    - UpdateCalculoTributarioDto: Campos a actualizar.
  Respuestas posibles:
    - 200: Cálculo actualizado correctamente.
    - 400: Datos inválidos o cálculo inactivo.
    - 401: No autorizado.
    - 404: No se encontró el cálculo solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar cálculo tributario' })
  @ApiParam({ name: 'id', description: 'UUID del cálculo tributario' })
  @ApiResponse({ status: 200, description: 'Actualizado.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCalculoTributarioDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<CalculoTributarioMessageResponse> {
    return this.calculoTributarioService.actualizar(id, dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/calculo-tributario/:id/estado
  Método HTTP: PATCH
  Descripción: Activa o inactiva un cálculo tributario alternando su estado.
  Parámetros de ruta (Param):
    - id: Identificador UUID del cálculo.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el cálculo solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar cálculo tributario' })
  @ApiParam({ name: 'id', description: 'UUID del cálculo tributario' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<CalculoTributarioMessageResponse> {
    return this.calculoTributarioService.cambiarEstado(id, idUsuario);
  }
}
