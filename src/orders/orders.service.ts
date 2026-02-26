import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WebsocketsGateway } from '../websockets/websockets.gateway';
import type { Order } from '../data/store/store.interface';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { OrderMongo } from '../database/schemas/order.schema';
import { orderDocToDomain } from '../database/mappers';

/** Computes priority score: 100 - (hours since creation * 10). Min 0, default 100 if no aging. */
function computePriorityScore(createdAt: Date): number {
  const hoursSinceCreation =
    (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60);
  const score = Math.max(0, Math.round(100 - hoursSinceCreation * 10));
  return Math.min(100, score);
}

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(OrderMongo.name)
    private readonly orderModel: Model<OrderMongo>,
    private readonly ws: WebsocketsGateway,
  ) {}

  /** @returns All orders */
  async findAll(): Promise<Order[]> {
    const docs = await this.orderModel
      .find()
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return docs.map((d) =>
      orderDocToDomain(d as unknown as Record<string, unknown>),
    );
  }

  /** @returns Order by id or throws NotFoundException */
  async findById(id: string): Promise<Order> {
    const doc = await this.orderModel.findById(id).exec();
    if (!doc) throw new NotFoundException(`Order ${id} not found`);
    return orderDocToDomain(doc);
  }

  /** Creates a new order */
  async create(dto: CreateOrderDto): Promise<Order> {
    const now = new Date();
    const units = dto.units;
    const doc = new this.orderModel({
      status: dto.status,
      units,
      lineItems: dto.lineItems.map((li) => ({
        item: li.item,
        quantity: li.quantity,
      })),
      assignedUser: dto.assignedUser,
      priorityScore: computePriorityScore(now),
      eta: dto.eta ? new Date(dto.eta) : undefined,
      auditPassRate: dto.auditPassRate,
      slotUsagePercent: dto.slotUsagePercent,
      palletsInProgress: dto.palletsInProgress,
      availableLocations: dto.availableLocations,
    });
    await doc.save();
    const order = orderDocToDomain(doc);
    this.ws.emitOrderCreated(order);
    return order;
  }

  /** Updates an order. Throws ConflictException if updatedAt mismatch (optimistic lock). */
  async update(id: string, dto: UpdateOrderDto): Promise<Order> {
    const doc = await this.orderModel.findById(id).exec();
    if (!doc) throw new NotFoundException(`Order ${id} not found`);

    const currentUpdatedAt = dto.updatedAt
      ? new Date(dto.updatedAt)
      : undefined;
    const existingUpdatedAt = new Date(
      (doc as unknown as { updatedAt: Date }).updatedAt,
    );
    if (
      currentUpdatedAt &&
      existingUpdatedAt.getTime() !== currentUpdatedAt.getTime()
    ) {
      throw new ConflictException('Order was modified by another request');
    }

    const update: Record<string, unknown> = {};
    if (dto.status !== undefined) update.status = dto.status;
    if (dto.units !== undefined) update.units = dto.units;
    if (dto.lineItems !== undefined) {
      update.lineItems = dto.lineItems.map((li) => ({
        item: li.item,
        quantity: li.quantity,
      }));
    }
    if (dto.assignedUser !== undefined) update.assignedUser = dto.assignedUser;
    if (dto.eta !== undefined)
      update.eta = dto.eta ? new Date(dto.eta) : undefined;
    if (dto.auditPassRate !== undefined)
      update.auditPassRate = dto.auditPassRate;
    if (dto.slotUsagePercent !== undefined)
      update.slotUsagePercent = dto.slotUsagePercent;
    if (dto.palletsInProgress !== undefined)
      update.palletsInProgress = dto.palletsInProgress;
    if (dto.availableLocations !== undefined)
      update.availableLocations = dto.availableLocations;

    const merged = {
      ...doc.toObject(),
      ...update,
      createdAt: (doc as unknown as { createdAt: Date }).createdAt,
    };
    update.priorityScore = computePriorityScore(merged.createdAt);

    const updated = await this.orderModel
      .findByIdAndUpdate(
        id,
        { $set: update },
        { new: true, runValidators: true },
      )
      .exec();
    if (!updated)
      throw new ConflictException('Order was modified by another request');

    const order = orderDocToDomain(updated);
    this.ws.emitOrderUpdated(order);
    return order;
  }

  /** Deletes an order. Throws NotFoundException if not found. */
  async delete(id: string): Promise<void> {
    const result = await this.orderModel.findByIdAndDelete(id).exec();
    if (!result) throw new NotFoundException(`Order ${id} not found`);
    this.ws.emitOrderDeleted(id);
  }
}
