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

import { PagoService } from './pago.service';
import { CreatePagoDto } from './dto/create-pago.dto';
import { UpdatePagoDto } from './dto/update-pago.dto';
import { QueryPagoDto } from './dto/query-pago.dto';
import { VerificarPagoDto } from './dto/verificar-pago.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Pago / Pagos')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('pagos')
export class PagoController {
  constructor(private readonly pagoService: PagoService) {}

  @Post()
  @ApiOperation({
    summary: 'Registrar pago',
    description: 'Registra un nuevo pago en el sistema.',
  })
  @ApiResponse({
    status: 201,
    description: 'Pago registrado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos.',
  })
  @ApiResponse({
    status: 409,
    description: 'El pago ya se encuentra registrado.',
  })
  crear(@Body() dto: CreatePagoDto, @IdUsuarioAutenticado() userId: string) {
    return this.pagoService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar pagos',
    description:
      'Permite buscar, filtrar, ordenar y paginar los pagos registrados.',
  })
  @ApiOkResponse({
    description: 'Listado de pagos obtenido correctamente.',
  })
  listar(@Query() query: QueryPagoDto) {
    return this.pagoService.listar(query);
  }

  @Get('cotizacion/:cotizacionId')
  @ApiOperation({
    summary: 'Obtener pagos por cotización',
    description: 'Lista los pagos relacionados con una cotización.',
  })
  @ApiParam({
    name: 'cotizacionId',
    description: 'Identificador UUID de la cotización.',
  })
  buscarPorCotizacion(@Param('cotizacionId') cotizacionId: string) {
    return this.pagoService.buscarPorCotizacion(cotizacionId);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener pago por ID',
    description: 'Busca un pago mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del pago.',
  })
  @ApiResponse({
    status: 200,
    description: 'Pago encontrado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Pago no encontrado.',
  })
  obtenerPorId(@Param('id') id: string) {
    return this.pagoService.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar pago',
    description: 'Modifica los datos de un pago pendiente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del pago.',
  })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdatePagoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.pagoService.actualizar(id, dto, userId);
  }

  @Patch(':id/verificar')
  @ApiOperation({
    summary: 'Verificar pago',
    description: 'Confirma o rechaza un pago pendiente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del pago.',
  })
  verificar(
    @Param('id') id: string,
    @Body() dto: VerificarPagoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.pagoService.verificar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado de pago',
    description: 'Alterna el estado entre ACTIVO e INACTIVO.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del pago.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.pagoService.cambiarEstado(id, userId);
  }
}
