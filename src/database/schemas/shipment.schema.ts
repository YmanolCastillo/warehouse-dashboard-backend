import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { ShipmentStatus } from '../../data/store/store.interface';

export type ShipmentDocument = ShipmentMongo & Document;

@Schema({ timestamps: true })
export class ShipmentMongo {
  @Prop({ required: true })
  carrier!: string;

  @Prop({ required: true })
  eta!: Date;

  @Prop({ required: true })
  pallets!: number;

  @Prop({ required: true })
  dock!: string;

  @Prop({ required: true, enum: ShipmentStatus, type: String })
  status!: ShipmentStatus;
}

export const ShipmentSchema = SchemaFactory.createForClass(ShipmentMongo);

ShipmentSchema.set('toJSON', {
  virtuals: true,
  transform: (
    _doc: unknown,
    ret: { _id?: unknown; __v?: unknown; id?: string },
  ) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});
