import {
  Body,
  Controller,
  Get,
  Param,
  ParseArrayPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TipoTramiteService } from './tipo-tramite.service';
import { CreateTipoTramiteDto } from './dto/create-tipo-tramite.dto';
import { UpdateTipoTramiteDto } from './dto/update-tipo-tramite.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import {
  GRUPOS_TIPO_TRAMITE,
  type GrupoTipoTramite,
} from './entities/tipo-tramite.entity';

class ListarTiposTramiteQueryDto {
  @IsOptional()
  @IsIn(GRUPOS_TIPO_TRAMITE)
  grupo?: GrupoTipoTramite;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  search?: string;

  @IsOptional()
  @IsIn(['ACTIVO', 'INACTIVO', 'TODOS'])
  status?: 'ACTIVO' | 'INACTIVO' | 'TODOS';

  @IsOptional()
  @IsUUID('4')
  unidad_organizacional_id?: string;
}

@ApiTags('Trámites / Tipos de trámite')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tipos-tramite')
export class TipoTramiteController {
  constructor(private readonly service: TipoTramiteService) {}

  @Get()
  listar(@Query() query: ListarTiposTramiteQueryDto) {
    return this.service.listar(query);
  }

  @Get('por-unidad/:unidadesIds')
  listarPorUnidad(
    @Param(
      'unidadesIds',
      new ParseArrayPipe({
        items: String,
        separator: ',',
        optional: false,
      }),
    )
    unidadesIds: string[],
  ) {
    return this.service.listarPorUnidad(unidadesIds);
  }

  @Get(':id')
  buscarPorId(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  crear(
    @Body() dto: CreateTipoTramiteDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.crear(dto, userId);
  }

  @Patch(':id')
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTipoTramiteDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.cambiarEstado(id, userId);
  }
}
