import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TipoTramite } from './entities/tipo-tramite.entity';
import { TipoTramiteController } from './tipo-tramite.controller';
import { TipoTramiteService } from './tipo-tramite.service';

@Module({
  imports: [TypeOrmModule.forFeature([TipoTramite])],
  controllers: [TipoTramiteController],
  providers: [TipoTramiteService],
  exports: [TipoTramiteService],
})
export class TipoTramiteModule {}
