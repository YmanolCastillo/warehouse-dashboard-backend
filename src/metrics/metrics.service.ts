import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OrderMongo } from '../database/schemas/order.schema';
import { ShipmentMongo } from '../database/schemas/shipment.schema';

export interface KpisDto {
  totalOrdersToday: number;
  totalUnits: number;
  totalPallets: number;
  percentOnTime: number;
}

@Injectable()
export class MetricsService {
  constructor(
    @InjectModel(OrderMongo.name)
    private readonly orderModel: Model<OrderMongo>,
    @InjectModel(ShipmentMongo.name)
    private readonly shipmentModel: Model<ShipmentMongo>,
  ) {}

  async getKpis(): Promise<KpisDto> {
    const [orders, shipments] = await Promise.all([
      this.orderModel.find().lean().exec(),
      this.shipmentModel.find().lean().exec(),
    ]);
    const now = new Date();

    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    type OrderLean = { createdAt?: Date; units?: number; eta?: Date };
    type ShipmentLean = { pallets?: number; eta?: Date };
    const totalOrdersToday = (orders as OrderLean[]).filter(
      (o) => new Date(o.createdAt ?? 0) >= startOfToday,
    ).length;

    const totalUnits = (orders as OrderLean[]).reduce(
      (sum, o) => sum + (o.units ?? 0),
      0,
    );

    const orderPallets = 0;
    const shipmentPallets = (shipments as ShipmentLean[]).reduce(
      (sum, s) => sum + (s.pallets ?? 0),
      0,
    );
    const totalPallets = orderPallets + shipmentPallets;

    const itemsWithEta: { eta?: Date }[] = [
      ...(orders as OrderLean[]).map((o) => ({ eta: o.eta })),
      ...(shipments as ShipmentLean[]).map((s) => ({ eta: s.eta })),
    ];
    const withEta = itemsWithEta.filter((i) => i.eta != null);
    const onTime =
      withEta.length === 0
        ? 1
        : withEta.filter((i) => new Date(i.eta!).getTime() >= now.getTime())
            .length / withEta.length;

    const percentOnTime = Math.round(onTime * 100);

    return {
      totalOrdersToday,
      totalUnits,
      totalPallets,
      percentOnTime,
    };
  }
}
