import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WebsocketsGateway } from '../websockets/websockets.gateway';
import type { Shipment } from '../data/store/store.interface';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { ShipmentMongo } from '../database/schemas/shipment.schema';
import { shipmentDocToDomain } from '../database/mappers';

@Injectable()
export class ShipmentsService {
  constructor(
    @InjectModel(ShipmentMongo.name)
    private readonly shipmentModel: Model<ShipmentMongo>,
    private readonly ws: WebsocketsGateway,
  ) {}

  /** @returns All shipments */
  async findAll(): Promise<Shipment[]> {
    const docs = await this.shipmentModel
      .find()
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return docs.map((d) =>
      shipmentDocToDomain(d as unknown as Record<string, unknown>),
    );
  }

  /** @returns Shipment by id or throws NotFoundException */
  async findById(id: string): Promise<Shipment> {
    const doc = await this.shipmentModel.findById(id).exec();
    if (!doc) throw new NotFoundException(`Shipment ${id} not found`);
    return shipmentDocToDomain(doc);
  }

  /** Creates a new shipment */
  async create(dto: CreateShipmentDto): Promise<Shipment> {
    const doc = new this.shipmentModel({
      carrier: dto.carrier,
      eta: new Date(dto.eta),
      pallets: dto.pallets,
      dock: dto.dock,
      status: dto.status,
    });
    await doc.save();
    const shipment = shipmentDocToDomain(doc);
    this.ws.emitShipmentCreated(shipment);
    return shipment;
  }

  /** Updates a shipment. Throws ConflictException if updatedAt mismatch (optimistic lock). */
  async update(id: string, dto: UpdateShipmentDto): Promise<Shipment> {
    const doc = await this.shipmentModel.findById(id).exec();
    if (!doc) throw new NotFoundException(`Shipment ${id} not found`);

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
      throw new ConflictException('Shipment was modified by another request');
    }

    const update: Record<string, unknown> = {};
    if (dto.carrier !== undefined) update.carrier = dto.carrier;
    if (dto.eta !== undefined) update.eta = new Date(dto.eta);
    if (dto.pallets !== undefined) update.pallets = dto.pallets;
    if (dto.dock !== undefined) update.dock = dto.dock;
    if (dto.status !== undefined) update.status = dto.status;

    const updated = await this.shipmentModel
      .findByIdAndUpdate(
        id,
        { $set: update },
        { new: true, runValidators: true },
      )
      .exec();
    if (!updated)
      throw new ConflictException('Shipment was modified by another request');

    const shipment = shipmentDocToDomain(updated);
    this.ws.emitShipmentUpdated(shipment);
    return shipment;
  }

  /** Deletes a shipment. Throws NotFoundException if not found. */
  async delete(id: string): Promise<void> {
    const result = await this.shipmentModel.findByIdAndDelete(id).exec();
    if (!result) throw new NotFoundException(`Shipment ${id} not found`);
    this.ws.emitShipmentDeleted(id);
  }
}
