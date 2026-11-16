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

import { AplicacionPagoService } from './aplicacion-pago.service';
import { CreateAplicacionPagoDto } from './dto/create-aplicacion-pago.dto';
import { QueryAplicacionPagoDto } from './dto/query-aplicacion-pago.dto.ts';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Pago / Aplicaciones de Pago')
@ApiBearerAuth()
@Controller('aplicaciones-pago')
@UseGuards(AuthGuard('jwt'))
export class AplicacionPagoController {
  constructor(private readonly aplicacionPagoService: AplicacionPagoService) {}

  @Post()
  @ApiOperation({
    summary: 'Crear una aplicación de pago',
    description:
      'Registra una aplicación de pago asociando un pago con una liquidación o cálculo tributario.',
  })
  @ApiResponse({
    status: 201,
    description: 'Aplicación de pago creada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o monto incorrecto.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Pago o destino no encontrado.',
  })
  crear(
    @Body() dto: CreateAplicacionPagoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.aplicacionPagoService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar aplicaciones de pago',
    description:
      'Obtiene aplicaciones de pago con filtros opcionales y paginación.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de aplicaciones de pago obtenido correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  listar(@Query() query: QueryAplicacionPagoDto) {
    return this.aplicacionPagoService.listar(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener aplicación de pago por ID',
    description:
      'Busca y devuelve el detalle de una aplicación de pago específica.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID de la aplicación de pago.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @ApiResponse({
    status: 200,
    description: 'Aplicación de pago encontrada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El identificador proporcionado no es un UUID válido.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Aplicación de pago no encontrada.',
  })
  buscarPorId(@Param('id', ParseUUIDPipe) id: string) {
    return this.aplicacionPagoService.buscarPorId(id);
  }

  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado de una aplicación de pago',
    description: 'Actualiza el estado de una aplicación de pago existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID de la aplicación de pago.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El identificador proporcionado no es un UUID válido.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Aplicación de pago no encontrada.',
  })
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.aplicacionPagoService.cambiarEstado(id, userId);
  }
}
