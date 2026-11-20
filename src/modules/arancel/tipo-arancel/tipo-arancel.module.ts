import { Module } from '@nestjs/common';
import { TipoArancelService } from './tipo-arancel.service';
import { TipoArancelController } from './tipo-arancel.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TipoArancel } from './entities/tipo-arancel.entity';

@Module({
  imports: [TypeOrmModule.forFeature([TipoArancel])],
  controllers: [TipoArancelController],
  providers: [TipoArancelService],
  exports: [TipoArancelService],
})
export class TipoArancelModule {}
