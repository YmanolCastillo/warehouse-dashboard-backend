import { IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class LineItemDto {
  @IsString()
  item!: string;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  quantity!: number;
}
