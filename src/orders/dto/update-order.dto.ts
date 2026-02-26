import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsArray,
  ValidateNested,
  Min,
  Max,
  IsDateString,
  IsString,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderStatus } from '../../data/store/store.interface';
import { LineItemDto } from './line-item.dto';

export class UpdateOrderDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsNumber()
  @Min(1, { message: 'Units must be positive' })
  @Type(() => Number)
  units?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LineItemDto)
  @ArrayMinSize(1, { message: 'At least one line item is required' })
  lineItems?: LineItemDto[];

  @IsOptional()
  @IsString()
  assignedUser?: string;

  @IsOptional()
  @IsDateString()
  eta?: string;

  @IsOptional()
  @IsDateString()
  updatedAt?: string;

  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'auditPassRate must be 0-100' })
  @Max(100, { message: 'auditPassRate must be 0-100' })
  @Type(() => Number)
  auditPassRate?: number;

  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'slotUsagePercent must be 0-100' })
  @Max(100, { message: 'slotUsagePercent must be 0-100' })
  @Type(() => Number)
  slotUsagePercent?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  palletsInProgress?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  availableLocations?: number;
}
