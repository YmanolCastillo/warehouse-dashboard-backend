import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { Model } from 'mongoose';
import { OrderMongo } from '../../database/schemas/order.schema';
import { ShipmentMongo } from '../../database/schemas/shipment.schema';
import { OrderStatus, ShipmentStatus } from '../store/store.interface';
import type { StoreData } from '../store/store.interface';

const STORE_JSON_PATH = join(process.cwd(), 'data', 'store.json');

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectModel(OrderMongo.name)
    private readonly orderModel: Model<OrderMongo>,
    @InjectModel(ShipmentMongo.name)
    private readonly shipmentModel: Model<ShipmentMongo>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedIfEmpty();
    await this.migrateExistingOrders();
  }

  /**
   * Updates existing orders missing auditPassRate/slotUsagePercent.
   * Run on every startup so old data gets the new fields.
   */
  async migrateExistingOrders(): Promise<void> {
    const preShipResult = await this.orderModel
      .updateMany(
        {
          status: OrderStatus.PreShipAudit,
          $or: [{ auditPassRate: { $exists: false } }, { auditPassRate: null }],
        },
        { $set: { auditPassRate: 85 } },
      )
      .exec();
    const [putAwaySlot, putAwayPallets, putAwayLoc] = await Promise.all([
      this.orderModel
        .updateMany(
          {
            status: OrderStatus.PutAway,
            $or: [
              { slotUsagePercent: { $exists: false } },
              { slotUsagePercent: null },
            ],
          },
          { $set: { slotUsagePercent: 25 } },
        )
        .exec(),
      this.orderModel
        .updateMany(
          {
            status: OrderStatus.PutAway,
            $or: [
              { palletsInProgress: { $exists: false } },
              { palletsInProgress: null },
            ],
          },
          { $set: { palletsInProgress: 0 } },
        )
        .exec(),
      this.orderModel
        .updateMany(
          {
            status: OrderStatus.PutAway,
            $or: [
              { availableLocations: { $exists: false } },
              { availableLocations: null },
            ],
          },
          { $set: { availableLocations: 50 } },
        )
        .exec(),
    ]);
    const putAwayResult = {
      modifiedCount:
        putAwaySlot.modifiedCount +
        putAwayPallets.modifiedCount +
        putAwayLoc.modifiedCount,
    };
    if (preShipResult.modifiedCount > 0 || putAwayResult.modifiedCount > 0) {
      this.logger.log(
        `Migrated orders: ${preShipResult.modifiedCount} Pre-Ship Audit, ${putAwayResult.modifiedCount} Put Away`,
      );
    }
  }

  /**
   * Fill database with data (clears orders & shipments, preserves users).
   * Use via: yarn db:seed
   */
  async fillDatabase(): Promise<void> {
    this.logger.log('Filling database (clearing orders & shipments)...');
    await this.orderModel.deleteMany({}).exec();
    await this.shipmentModel.deleteMany({}).exec();
    if (existsSync(STORE_JSON_PATH)) {
      this.logger.log('Importing data from data/store.json');
      await this.importFromStoreJson();
    } else {
      this.logger.log('Seeding initial mock data');
      await this.seed();
    }
    await this.migrateExistingOrders();
    this.logger.log('Database filled successfully');
  }

  async seedIfEmpty(): Promise<void> {
    const ordersCount = await this.orderModel.countDocuments().exec();
    const shipmentsCount = await this.shipmentModel.countDocuments().exec();

    if (ordersCount > 0 || shipmentsCount > 0) {
      this.logger.log('Database has data, skipping seed');
      return;
    }

    if (existsSync(STORE_JSON_PATH)) {
      this.logger.log('Importing data from data/store.json');
      await this.importFromStoreJson();
    } else {
      this.logger.log('Seeding initial mock data');
      await this.seed();
    }
  }

  private async importFromStoreJson(): Promise<void> {
    try {
      const raw = readFileSync(STORE_JSON_PATH, 'utf-8');
      const data = JSON.parse(raw) as StoreData;

      const orders: Partial<OrderMongo>[] = (data.orders ?? []).map((o) => ({
        status: o.status,
        units: o.units,
        lineItems: o.lineItems,
        assignedUser: o.assignedUser,
        priorityScore: o.priorityScore,
        eta: o.eta ? new Date(o.eta) : undefined,
        shipmentId: o.shipmentId,
        ...(o.auditPassRate != null && {
          auditPassRate: o.auditPassRate as number,
        }),
        ...(o.slotUsagePercent != null && {
          slotUsagePercent: o.slotUsagePercent as number,
        }),
        ...(o.palletsInProgress != null && {
          palletsInProgress: o.palletsInProgress as number,
        }),
        ...(o.availableLocations != null && {
          availableLocations: o.availableLocations as number,
        }),
        createdAt: new Date(o.createdAt),
        updatedAt: new Date(o.updatedAt),
      }));

      const shipments: Partial<ShipmentMongo>[] = (data.shipments ?? []).map(
        (s) => ({
          carrier: s.carrier,
          eta: new Date(s.eta),
          pallets: s.pallets,
          dock: s.dock,
          status: s.status,
          createdAt: new Date(s.createdAt),
          updatedAt: new Date(s.updatedAt),
        }),
      );

      if (orders.length > 0) await this.orderModel.insertMany(orders);
      if (shipments.length > 0) await this.shipmentModel.insertMany(shipments);

      this.logger.log(
        `Imported ${orders.length} orders and ${shipments.length} shipments from data/store.json`,
      );
    } catch (err) {
      this.logger.warn(
        `Failed to import from data/store.json: ${err}. Falling back to default seed.`,
      );
      await this.seed();
    }
  }

  private async seed(): Promise<void> {
    const now = new Date();

    const orders: Partial<OrderMongo>[] = [
      {
        status: OrderStatus.Receiving,
        units: 120,
        lineItems: [
          { item: 'SKU-001', quantity: 60 },
          { item: 'SKU-002', quantity: 60 },
        ],
        priorityScore: 85,
      },
      {
        status: OrderStatus.PutAway,
        units: 200,
        lineItems: [{ item: 'SKU-003', quantity: 200 }],
        priorityScore: 90,
        slotUsagePercent: 35,
        palletsInProgress: 2,
        availableLocations: 48,
      },
      {
        status: OrderStatus.Picking,
        units: 45,
        lineItems: [
          { item: 'SKU-004', quantity: 25 },
          { item: 'SKU-005', quantity: 20 },
        ],
        assignedUser: 'Juan Perez',
        priorityScore: 72,
        eta: new Date(now.getTime() + 2 * 60 * 60 * 1000),
      },
      {
        status: OrderStatus.Picking,
        units: 80,
        lineItems: [{ item: 'SKU-006', quantity: 80 }],
        assignedUser: 'Maria Garcia',
        priorityScore: 65,
        eta: new Date(now.getTime() + 1 * 60 * 60 * 1000),
      },
      {
        status: OrderStatus.PreShipAudit,
        units: 30,
        lineItems: [{ item: 'SKU-007', quantity: 30 }],
        priorityScore: 95,
        auditPassRate: 87,
      },
      {
        status: OrderStatus.Outbound,
        units: 150,
        lineItems: [
          { item: 'SKU-008', quantity: 100 },
          { item: 'SKU-009', quantity: 50 },
        ],
        priorityScore: 100,
        eta: new Date(now.getTime() - 1 * 60 * 60 * 1000),
      },
    ];

    const shipments: Partial<ShipmentMongo>[] = [
      {
        carrier: 'FedEx',
        eta: new Date(now.getTime() + 4 * 60 * 60 * 1000),
        pallets: 12,
        dock: 'Dock-A',
        status: ShipmentStatus.Scheduled,
      },
      {
        carrier: 'UPS',
        eta: now,
        pallets: 8,
        dock: 'Dock-B',
        status: ShipmentStatus.Arrived,
      },
      {
        carrier: 'DHL',
        eta: new Date(now.getTime() - 2 * 60 * 60 * 1000),
        pallets: 15,
        dock: 'Dock-C',
        status: ShipmentStatus.Unloading,
      },
      {
        carrier: 'USPS',
        eta: new Date(now.getTime() + 6 * 60 * 60 * 1000),
        pallets: 5,
        dock: 'Dock-D',
        status: ShipmentStatus.Scheduled,
      },
    ];

    await this.orderModel.insertMany(orders);
    await this.shipmentModel.insertMany(shipments);

    this.logger.log(
      `Seeded ${orders.length} orders and ${shipments.length} shipments`,
    );
  }
}
