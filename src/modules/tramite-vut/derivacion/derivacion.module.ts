import { Module } from '@nestjs/common';
import { DerivacionService } from './derivacion.service';
import { DerivacionController } from './derivacion.controller';
import { DependenciaModule } from 'src/modules/catalogo/dependencia/dependencia.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Derivacion } from './entities/derivacion.entity';
import { TramiteModule } from 'src/modules/tramite/tramite/tramite.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Derivacion]),
    DependenciaModule,
    TramiteModule,
  ],
  controllers: [DerivacionController],
  providers: [DerivacionService],
  exports: [DerivacionService],
})
export class DerivacionModule {}
