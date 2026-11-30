/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-calculo-detalle.controller.ts
 * Descripción:
 * Controlador encargado de exponer los endpoints para el registro,
 * consulta, actualización y cambio de estado de los detalles
 * de las configuraciones de cálculo de arancel.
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
} from '@nestjs/swagger';

import { CreateArancelCalculoDetalleDto } from './dto/create-arancel-calculo-detalle.dto';
import { UpdateArancelCalculoDetalleDto } from './dto/update-arancel-calculo-detalle.dto';
import { QueryArancelCalculoDetalleDto } from './dto/query-arancel-calculo-detalle.dto';

import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { ArancelCalculoDetalleService } from './arancel-calculo-detalles.service';
import { CreateVariosArancelCalculoDetalleDto } from './dto/create-varios-arancel-calculo-detalle.dto';

/**
 * Controlador: ArancelCalculoDetalleController
 * Descripción:
 * Gestiona las solicitudes HTTP relacionadas con los detalles
 * de las configuraciones de cálculo de arancel y delega
 * su procesamiento al servicio correspondiente.
 *
 * Desarrollado por: Missael Apaza - Fecha: 25/11/2026
 */

@ApiTags('Arancel / Arancel Cálculo Detalle')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('arancel-calculo-detalle')
export class ArancelCalculoDetalleController {
  constructor(
    private readonly arancelCalculoDetalleService: ArancelCalculoDetalleService,
  ) {}

  /*
   * Nombre de la ruta: arancel-calculo-detalle
   * Método HTTP: POST
   * Descripción:
   * Registra un nuevo detalle de cálculo asociado
   * a una configuración de cálculo de arancel.
   *
   * Cuerpo de la solicitud (Body):
   *   - CreateArancelCalculoDetalleDto: Datos del detalle de cálculo.
   *
   * Respuestas posibles:
   *   - 201: Detalle de cálculo registrado correctamente.
   *   - 400: Datos de entrada inválidos.
   *   - 403: Acceso denegado.
   *   - 404: Configuración de cálculo no encontrada o inactiva.
   *   - 409: Registro duplicado.
   *
   * Fecha: 2026-11-25
   * Autor: Missael Apaza
   *
   * Notas adicionales:
   * El identificador del usuario se obtiene mediante
   * el decorador IdUsuarioAutenticado desde el JWT.
   */
  @Post()
  @ApiOperation({
    summary: 'Registrar detalle de cálculo',
    description:
      'Registra un nuevo detalle de cálculo asociado a una configuración de cálculo de arancel.',
  })
  @ApiResponse({
    status: 201,
    description: 'Detalle de cálculo registrado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos o rango incorrecto.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Configuración de cálculo no encontrada o inactiva.',
  })
  @ApiResponse({
    status: 409,
    description:
      'Ya existe un detalle con el mismo orden para la configuración.',
  })
  crear(
    @Body() dto: CreateArancelCalculoDetalleDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelCalculoDetalleService.crear(dto, userId);
  }

  /*
   * Registrar varios detalles de cálculo.
   */
  @Post('varios')
  @ApiOperation({
    summary: 'Registrar varios detalles de cálculo',
    description:
      'Registra múltiples rangos de cálculo y asigna automáticamente el orden de cada uno.',
  })
  @ApiResponse({
    status: 201,
    description: 'Detalles de cálculo registrados correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'Una configuración de cálculo no existe o está inactiva.',
  })
  @ApiResponse({
    status: 409,
    description: 'Existe un conflicto con los rangos registrados.',
  })
  crearVarios(
    @Body() dto: CreateVariosArancelCalculoDetalleDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelCalculoDetalleService.crearVarios(dto, userId);
  }

  /*
   * Nombre de la ruta: arancel-calculo-detalle
   * Método HTTP: GET
   * Descripción:
   * Obtiene los detalles de cálculo aplicando filtros,
   * ordenamiento y paginación.
   *
   * Parámetros de consulta (Query):
   *   - QueryArancelCalculoDetalleDto: Filtros de búsqueda,
   *     orden y paginación.
   *
   * Respuestas posibles:
   *   - 200: Listado obtenido correctamente.
   *   - 400: Campo de ordenamiento inválido.
   *   - 403: Acceso denegado.
   *
   * Fecha: 2026-11-25
   * Autor: Missael Apaza
   */
  @Get()
  @ApiOperation({
    summary: 'Listar detalles de cálculo',
    description:
      'Permite buscar, filtrar, ordenar y paginar los detalles de las configuraciones de cálculo.',
  })
  @ApiOkResponse({
    description: 'Listado de detalles de cálculo obtenido correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Campo de ordenamiento inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  listar(@Query() query: QueryArancelCalculoDetalleDto) {
    return this.arancelCalculoDetalleService.listar(query);
  }

  /*
   * Nombre de la ruta: arancel-calculo-detalle/:id
   * Método HTTP: GET
   * Descripción:
   * Obtiene un detalle de cálculo mediante su identificador único.
   *
   * Parámetros de ruta (Param):
   *   - id: Identificador UUID del detalle de cálculo.
   *
   * Respuestas posibles:
   *   - 200: Registro encontrado.
   *   - 403: Acceso denegado.
   *   - 404: Registro no encontrado.
   *
   * Fecha: 2026-11-25
   * Autor: Missael Apaza
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener detalle de cálculo por ID',
    description:
      'Obtiene un detalle de cálculo mediante su identificador único.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del detalle de cálculo.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalle de cálculo obtenido correctamente.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de cálculo no encontrado.',
  })
  obtenerPorId(@Param('id') id: string) {
    return this.arancelCalculoDetalleService.buscarPorId(id);
  }

  @Get('por-configuracion/:arancelCalculoId')
  @ApiOperation({
    summary: 'Listar detalles por configuración de cálculo',
    description:
      'Obtiene todos los detalles asociados a una configuración de cálculo de arancel, ordenados por su número de orden.',
  })
  @ApiParam({
    name: 'arancelCalculoId',
    description: 'Identificador UUID de la configuración de cálculo.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiOkResponse({
    description:
      'Detalles de la configuración de cálculo obtenidos correctamente.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe la configuración de cálculo indicada.',
  })
  listarPorConfiguracion(@Param('arancelCalculoId') arancelCalculoId: string) {
    return this.arancelCalculoDetalleService.listarPorConfiguracion(
      arancelCalculoId,
    );
  }

  /*
   * Nombre de la ruta: arancel-calculo-detalle/:id
   * Método HTTP: PATCH
   * Descripción:
   * Actualiza parcialmente los datos de un detalle de cálculo.
   *
   * Parámetros de ruta (Param):
   *   - id: Identificador UUID del detalle de cálculo.
   *
   * Cuerpo de la solicitud (Body):
   *   - UpdateArancelCalculoDetalleDto: Campos que se desean actualizar.
   *
   * Respuestas posibles:
   *   - 200: Detalle de cálculo actualizado correctamente.
   *   - 400: Datos de actualización inválidos.
   *   - 403: Acceso denegado.
   *   - 404: Registro o configuración de cálculo no encontrados.
   *   - 409: Registro inactivo o número de orden duplicado.
   *
   * Fecha: 2026-11-25
   * Autor: Missael Apaza
   *
   * Notas adicionales:
   * El identificador del usuario se obtiene desde el JWT.
   */

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar detalle de cálculo',
    description: 'Modifica los datos de un detalle de cálculo existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del detalle de cálculo.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalle de cálculo actualizado correctamente.',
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
    description: 'Detalle o configuración de cálculo no encontrados.',
  })
  @ApiResponse({
    status: 409,
    description:
      'No se puede actualizar un detalle inactivo o existe un orden duplicado.',
  })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateArancelCalculoDetalleDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelCalculoDetalleService.actualizar(id, dto, userId);
  }

  /*
   * Nombre de la ruta: arancel-calculo-detalle/:id/estado
   * Método HTTP: PATCH
   * Descripción:
   * Cambia el estado de un detalle de cálculo entre
   * ACTIVO e INACTIVO.
   *
   * Parámetros de ruta (Param):
   *   - id: Identificador UUID del detalle de cálculo.
   *
   * Respuestas posibles:
   *   - 200: Estado actualizado correctamente.
   *   - 403: Acceso denegado.
   *   - 404: Registro no encontrado.
   *   - 409: La configuración padre está inactiva.
   *
   * Fecha: 2026-11-25
   * Autor: Missael Apaza
   *
   * Notas adicionales:
   * No requiere body; el nuevo estado se deriva del estado actual.
   */
  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado del detalle de cálculo',
    description:
      'Alterna el estado del registro entre ACTIVO e INACTIVO. Para reactivar, la configuración de cálculo padre debe estar activa.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del detalle de cálculo.',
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
    description: 'Detalle de cálculo no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description:
      'No se puede activar el detalle porque su configuración de cálculo está inactiva.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelCalculoDetalleService.cambiarEstado(id, userId);
  }
}
