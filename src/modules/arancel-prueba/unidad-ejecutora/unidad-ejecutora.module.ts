import { Module } from '@nestjs/common';
import { UnidadEjecutoraService } from './unidad-ejecutora.service';
import { UnidadEjecutoraController } from './unidad-ejecutora.controller';

@Module({
  controllers: [UnidadEjecutoraController],
  providers: [UnidadEjecutoraService],
})
export class UnidadEjecutoraModule {}
