/**
 * Módulo: Catálogo - Sucursal
 * Archivo: sucursal.controller.ts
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
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { SucursalService } from './sucursal.service';
import { CreateSucursalDto } from './dto/create-sucursal.dto';
import { UpdateSucursalDto } from'./dto/update-sucursal.dto';
import { QuerySucursalDto } from './dto/query-sucursal.dto';
import {
  SucursalMessageResponse,
  SucursalResponse,
} from './interface/sucursal-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Catálogos / Sucursales')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('sucursal')
export class SucursalController {
  constructor(private readonly sucursalService: SucursalService) {}

  @Post()
  @ApiOperation({
    summary: 'Registrar sucursal',
    description: 'Registra una nueva sucursal.',
  })
  @ApiResponse({
    status: 201,
    description: 'Sucursal registrada correctamente.',
  })
  @ApiResponse({ status: 400, description: 'Datos de entrada inválidos.' })
  @ApiResponse({ status: 409, description: 'Ya existe una sucursal con ese nombre.' })
  crear(
    @Body() dto: CreateSucursalDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<SucursalMessageResponse> {
    return this.sucursalService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar sucursales con filtros y paginación',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de sucursales obtenido correctamente.',
  })
  listar(
    @Query() query: QuerySucursalDto,
  ): Promise<PaginatedResponse<SucursalResponse>> {
    return this.sucursalService.listar(query);
  }

  @Get('activas')
  @ApiOperation({
    summary: 'Listar sucursales activas',
    description:
      'Devuelve la lista plana de sucursales activas sin paginación. Pensado para poblar selects.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de sucursales activas obtenido correctamente.',
  })
  listarActivas(): Promise<SucursalResponse[]> {
    return this.sucursalService.listarActivas();
  }

  @Get('nombre/:nombre')
  @ApiOperation({ summary: 'Obtener sucursal por nombre' })
  @ApiParam({ name: 'nombre', example: 'CENTRAL - LA PAZ' })
  @ApiResponse({ status: 200, description: 'Registro encontrado.' })
  @ApiResponse({
    status: 404,
    description: 'No existe una sucursal activa para ese nombre.',
  })
  buscarPorNombre(@Param('nombre') nombre: string): Promise<SucursalResponse> {
    return this.sucursalService.buscarPorNombre(nombre);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener sucursal por ID' })
  @ApiParam({ name: 'id', example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee' })
  @ApiResponse({ status: 200, description: 'Registro encontrado.' })
  @ApiResponse({ status: 404, description: 'Registro no encontrado.' })
  buscarPorId(@Param('id') id: string): Promise<SucursalResponse> {
    return this.sucursalService.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar sucursal' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, description: 'Sucursal actualizada correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o sucursal inactiva.' })
  @ApiResponse({ status: 404, description: 'Registro no encontrado.' })
  @ApiResponse({ status: 409, description: 'Ya existe una sucursal con ese nombre.' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateSucursalDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<SucursalMessageResponse> {
    return this.sucursalService.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado de sucursal',
    description: 'Alterna el estado entre ACTIVO e INACTIVO.',
  })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, description: 'Estado actualizado correctamente.' })
  @ApiResponse({ status: 404, description: 'Registro no encontrado.' })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<SucursalMessageResponse> {
    return this.sucursalService.cambiarEstado(id, userId);
  }
}