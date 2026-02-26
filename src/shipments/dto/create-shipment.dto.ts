import {
  IsEnum,
  IsNumber,
  IsString,
  IsDateString,
  Min,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ShipmentStatus } from '../../data/store/store.interface';

export class CreateShipmentDto {
  @IsString()
  @IsNotEmpty()
  carrier!: string;

  @IsDateString()
  eta!: string;

  @IsNumber()
  @Min(1, { message: 'Pallets must be positive' })
  @Type(() => Number)
  pallets!: number;

  @IsString()
  @IsNotEmpty()
  dock!: string;

  @IsEnum(ShipmentStatus)
  status!: ShipmentStatus;
}
