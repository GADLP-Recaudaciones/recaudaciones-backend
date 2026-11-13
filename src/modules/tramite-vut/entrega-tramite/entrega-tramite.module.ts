import { Module } from '@nestjs/common';
import { EntregaController } from './entrega-tramite.controller';
import { EntregaService } from './entrega-tramite.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Entrega } from './entities/entrega-tramite.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { TramiteModule } from 'src/modules/tramite/tramite/tramite.module';

@Module({
  imports: [TypeOrmModule.forFeature([Entrega, Tramite]), TramiteModule],
  controllers: [EntregaController],
  providers: [EntregaService],
})
export class EntregaTramiteModule {}
