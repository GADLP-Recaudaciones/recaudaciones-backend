import { Module } from '@nestjs/common';
import { ArancelGeneralService } from './arancel-general.service';
import { ArancelGeneralController } from './arancel-general.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ArancelGeneral } from './entities/arancel-general.entity';
import { UnidadEjecutora } from '../unidad-ejecutora/entities/unidad-ejecutora.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ArancelGeneral, UnidadEjecutora])],
  controllers: [ArancelGeneralController],
  providers: [ArancelGeneralService],
})
export class ArancelGeneralModule {}
