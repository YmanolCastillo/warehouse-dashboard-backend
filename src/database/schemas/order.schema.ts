import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { OrderStatus } from '../../data/store/store.interface';

export type OrderDocument = OrderMongo & Document;

@Schema({ _id: false })
export class LineItemMongo {
  @Prop({ required: true })
  item!: string;

  @Prop({ required: true })
  quantity!: number;
}

@Schema({ timestamps: true })
export class OrderMongo {
  @Prop({ required: true, enum: OrderStatus, type: String })
  status!: OrderStatus;

  @Prop({ required: true })
  units!: number;

  @Prop({ type: [LineItemMongo], required: true })
  lineItems!: LineItemMongo[];

  @Prop()
  assignedUser?: string;

  @Prop()
  priorityScore?: number;

  @Prop()
  eta?: Date;

  @Prop()
  shipmentId?: string;

  /** Pre-Ship Audit: % of items passed (0-100). */
  @Prop({ min: 0, max: 100 })
  auditPassRate?: number;

  /** Put Away: % of slot/capacity used (0-100). */
  @Prop({ min: 0, max: 100 })
  slotUsagePercent?: number;

  /** Put Away: pallets currently being put away. */
  @Prop({ min: 0 })
  palletsInProgress?: number;

  /** Put Away: count of available slot locations. */
  @Prop({ min: 0 })
  availableLocations?: number;
}

export const OrderSchema = SchemaFactory.createForClass(OrderMongo);

OrderSchema.set('toJSON', {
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
