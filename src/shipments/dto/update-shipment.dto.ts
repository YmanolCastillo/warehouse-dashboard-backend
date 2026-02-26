import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsDateString,
  Min,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ShipmentStatus } from '../../data/store/store.interface';

export class UpdateShipmentDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  carrier?: string;

  @IsOptional()
  @IsDateString()
  eta?: string;

  @IsOptional()
  @IsNumber()
  @Min(1, { message: 'Pallets must be positive' })
  @Type(() => Number)
  pallets?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  dock?: string;

  @IsOptional()
  @IsEnum(ShipmentStatus)
  status?: ShipmentStatus;

  @IsOptional()
  @IsDateString()
  updatedAt?: string;
}
