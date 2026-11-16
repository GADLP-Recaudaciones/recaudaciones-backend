import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryPagoDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    description: 'Filtrar por estado funcional del pago.',
    enum: ['PENDIENTE', 'CONFIRMADO', 'RECHAZADO'],
    example: 'PENDIENTE',
  })
  @IsOptional()
  @IsIn(['PENDIENTE', 'CONFIRMADO', 'RECHAZADO'], {
    message: 'El estado debe ser PENDIENTE, CONFIRMADO o RECHAZADO.',
  })
  estado_pago?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por tipo o medio de pago.',
    example: 'TRANSFERENCIA',
    maxLength: 30,
  })
  @IsOptional()
  @IsString({ message: 'El tipo de pago debe ser texto.' })
  @MaxLength(30, {
    message: 'El tipo de pago no debe superar los 30 caracteres.',
  })
  tipo?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por cotización.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsOptional()
  @IsUUID('4', { message: 'La cotización debe tener un UUID válido.' })
  cotizacion_id?: string;
}
