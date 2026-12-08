import { ApiProperty } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsUUID } from 'class-validator';

/** Lista completa de roles que quedarán asignados al usuario. */
export class ReemplazarRolesUsuarioDto {
  @ApiProperty({
    description: 'Roles que quedarán asignados; una lista vacía retira todos.',
    type: [String],
    example: [
      '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
      '9b461287-8416-412e-84e7-b5c77615ea2b',
    ],
  })
  @IsArray({ message: 'Los roles deben enviarse como una lista' })
  @ArrayUnique({ message: 'No se permiten roles duplicados' })
  @IsUUID('4', {
    each: true,
    message: 'Cada rol debe tener un identificador UUID válido',
  })
  roles!: string[];
}
