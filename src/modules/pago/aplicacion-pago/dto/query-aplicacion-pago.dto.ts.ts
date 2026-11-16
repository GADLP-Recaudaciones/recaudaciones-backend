import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryAplicacionPagoDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    description: 'Filtrar aplicaciones por identificador del pago.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'El ID del pago debe ser un UUID válido.',
  })
  pago_id?: string;

  @ApiPropertyOptional({
    description: 'Filtrar aplicaciones por identificador de liquidación.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'El ID de la liquidación debe ser un UUID válido.',
  })
  liquidacion_id?: string;

  @ApiPropertyOptional({
    description:
      'Filtrar aplicaciones por identificador del cálculo tributario.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'El ID del cálculo tributario debe ser un UUID válido.',
  })
  calculo_id?: string;
}
