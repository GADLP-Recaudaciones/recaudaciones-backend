/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-calculo.controller.ts
 * Descripción:
 * Controlador encargado de exponer los endpoints para el registro,
 * consulta, actualización y cambio de estado de las configuraciones
 * de cálculo de arancel.
 *
 * Desarrollado por: Missael Apaza - Fecha: 25/11/2026
 */

import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiOkResponse,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiBody,
} from '@nestjs/swagger';

import { ArancelCalculoService } from './arancel-calculo.service';

import { CreateArancelCalculoDto } from './dto/create-arancel-calculo.dto';
import { UpdateArancelCalculoDto } from './dto/update-arancel-calculo.dto';
import { QueryArancelCalculoDto } from './dto/query-arancel-calculo.dto';

import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { CalcularArancelDto } from './dto/calcule-arancel-calculo.dto';

@ApiTags('Arancel / Arancel Cálculo')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('arancel-calculo')
export class ArancelCalculoController {
  constructor(private readonly arancelCalculoService: ArancelCalculoService) {}

  /*
   * Nombre de la ruta: arancel-calculo
   * Método HTTP: POST
   * Descripción: Registra una nueva configuración de cálculo
   * asociada a un detalle de arancel.
   * Fecha: 2026-11-25
   * Autor: Missael Apaza
   */
  @Post()
  @ApiOperation({
    summary: 'Registrar configuración de cálculo',
    description:
      'Registra una nueva configuración de cálculo asociada a un detalle de arancel.',
  })
  @ApiResponse({
    status: 201,
    description: 'Configuración de cálculo registrada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos o vigencias incorrectas.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado o inactivo.',
  })
  @ApiResponse({
    status: 409,
    description: 'Configuración de cálculo duplicada.',
  })
  crear(
    @Body() dto: CreateArancelCalculoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelCalculoService.crear(dto, userId);
  }

  @Post('calcular')
  @ApiOperation({
    summary: 'Calcular arancel de protocolización',
    description:
      'Calcula el monto a pagar según el monto del contrato y los rangos configurados para el arancel.',
  })
  @ApiBody({
    type: CalcularArancelDto,
  })
  @ApiOkResponse({
    description: 'Cálculo realizado correctamente',
    schema: {
      example: {
        monto_a_pagar: 165.99,
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Datos inválidos o monto fuera de los rangos configurados',
  })
  @ApiNotFoundResponse({
    description: 'Arancel o configuración de cálculo no encontrada',
  })
  calcular(
    @Body() dto: CalcularArancelDto,
  ): Promise<{ monto_a_pagar: number }> {
    return this.arancelCalculoService.calcular(
      dto.arancel_detalle_id,
      dto.monto_contrato,
    );
  }
  /*
   * Nombre de la ruta: arancel-calculo
   * Método HTTP: GET
   * Descripción: Lista las configuraciones de cálculo con filtros,
   * ordenamiento y paginación.
   * Fecha: 2026-11-25
   * Autor: Missael Apaza
   */
  @Get()
  @ApiOperation({
    summary: 'Listar configuraciones de cálculo',
    description:
      'Permite buscar, filtrar, ordenar y paginar las configuraciones de cálculo.',
  })
  @ApiOkResponse({
    description: 'Listado de configuraciones obtenido correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Campo de ordenamiento inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  listar(@Query() query: QueryArancelCalculoDto) {
    return this.arancelCalculoService.listar(query);
  }

  /*
   * Nombre de la ruta: arancel-calculo/:id
   * Método HTTP: GET
   * Descripción: Obtiene una configuración de cálculo por su ID.
   * Fecha: 2026-11-25
   * Autor: Missael Apaza
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener configuración de cálculo por ID',
    description:
      'Obtiene una configuración de cálculo mediante su identificador único.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la configuración de cálculo.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Configuración de cálculo obtenida correctamente.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Configuración de cálculo no encontrada.',
  })
  obtenerPorId(@Param('id') id: string) {
    return this.arancelCalculoService.buscarPorId(id);
  }

  @Get('por-arancel-detalle/:arancelDetalleId')
  @ApiOperation({
    summary: 'Obtener configuración de cálculo por detalle de arancel',
    description:
      'Obtiene la configuración de cálculo asociada a un detalle de arancel.',
  })
  @ApiParam({
    name: 'arancelDetalleId',
    description: 'Identificador UUID del detalle de arancel.',
  })
  @ApiResponse({
    status: 200,
    description: 'Configuración encontrada.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe configuración para el detalle de arancel.',
  })
  obtenerPorArancelDetalle(
    @Param('arancelDetalleId') arancelDetalleId: string,
  ) {
    return this.arancelCalculoService.buscarPorArancelDetalle(arancelDetalleId);
  }

  @Get('tiene-configuracion/:arancelDetalleId')
  @ApiOperation({
    summary: 'Verificar si un arancel tiene configuración de cálculo',
  })
  @ApiParam({
    name: 'arancelDetalleId',
    description: 'Identificador del detalle de arancel',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Estado de configuración obtenido correctamente',
  })
  async tieneConfiguracion(
    @Param('arancelDetalleId') arancelDetalleId: string,
  ): Promise<{ permite_calculo: boolean }> {
    return this.arancelCalculoService.tieneConfiguracion(arancelDetalleId);
  }

  /*
   * Nombre de la ruta: arancel-calculo/:id
   * Método HTTP: PATCH
   * Descripción: Actualiza parcialmente una configuración de cálculo.
   * Fecha: 2026-11-25
   * Autor: Missael Apaza
   */
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar configuración de cálculo',
    description:
      'Modifica los datos de una configuración de cálculo existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la configuración de cálculo.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Configuración de cálculo actualizada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de actualización inválidos.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Configuración o detalle de arancel no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'No se puede actualizar una configuración inactiva.',
  })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateArancelCalculoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelCalculoService.actualizar(id, dto, userId);
  }

  /*
   * Nombre de la ruta: arancel-calculo/:id/estado
   * Método HTTP: PATCH
   * Descripción: Cambia el estado de una configuración de cálculo
   * entre ACTIVO e INACTIVO.
   * Fecha: 2026-11-25
   * Autor: Missael Apaza
   */
  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado de configuración de cálculo',
    description:
      'Alterna el estado de la configuración entre ACTIVO e INACTIVO.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la configuración de cálculo.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado actualizado correctamente.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Configuración de cálculo no encontrada.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelCalculoService.cambiarEstado(id, userId);
  }
}
