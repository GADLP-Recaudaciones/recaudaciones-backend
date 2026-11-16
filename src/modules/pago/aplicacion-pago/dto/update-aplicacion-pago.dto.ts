/**
 * Módulo: Pagos - Gestión de Recaudaciones
 * Archivo: update-pago.dto.ts
 * Descripción:
 * Define los datos permitidos para actualizar un pago.
 *
 * Desarrollado por: Missael Apaza
 */

import { PartialType } from '@nestjs/mapped-types';
import { CreatePagoDto } from '../../pago/dto/create-pago.dto';

export class UpdatePagoDto extends PartialType(CreatePagoDto) {}
