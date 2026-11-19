import { Module } from '@nestjs/common';
import { ArancelRequisitoService } from './arancel-requisito.service';
import { ArancelRequisitoController } from './arancel-requisito.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ArancelRequisito } from './entities/arancel-requisito.entity';
import { Requisito } from 'src/modules/catalogo/requisito/entities/requisito.entity';
import { ArancelDetalle } from '../arancel-detalle/entities/arancel-detalle.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ArancelRequisito, Requisito, ArancelDetalle]),
  ],
  controllers: [ArancelRequisitoController],
  providers: [ArancelRequisitoService],
})
export class ArancelRequisitoModule {}
