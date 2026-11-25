import { Module } from '@nestjs/common';
import { ArancelCalculoService } from './arancel-calculo.service';
import { ArancelCalculoController } from './arancel-calculo.controller';
import { ArancelCalculoDetallesModule } from '../arancel-calculo-detalles/arancel-calculo-detalles.module';

@Module({
  imports: [ArancelCalculoModule, ArancelCalculoDetallesModule],
  controllers: [ArancelCalculoController],
  providers: [ArancelCalculoService],
})
export class ArancelCalculoModule {}
