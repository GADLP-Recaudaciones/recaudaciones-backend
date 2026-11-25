import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TipoTramiteService } from './tipo-tramite.service';
import { CreateTipoTramiteDto } from './dto/create-tipo-tramite.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { IsIn, IsOptional } from 'class-validator';
import { GRUPOS_TIPO_TRAMITE, type GrupoTipoTramite } from './entities/tipo-tramite.entity';

class ListarTiposTramiteQueryDto {
  @IsOptional()
  @IsIn(GRUPOS_TIPO_TRAMITE)
  grupo?: GrupoTipoTramite;
}

@ApiTags('Trámites / Tipos de trámite')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tipos-tramite')
export class TipoTramiteController {
  constructor(private readonly service: TipoTramiteService) {}

  @Get()
  listar(@Query() query: ListarTiposTramiteQueryDto) {
    return this.service.listar(query.grupo);
  }

  @Post()
  crear(@Body() dto: CreateTipoTramiteDto, @IdUsuarioAutenticado() userId: string) {
    return this.service.crear(dto, userId);
  }
}
