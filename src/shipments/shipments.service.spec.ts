import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException } from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { WebsocketsGateway } from '../websockets/websockets.gateway';
import { ShipmentMongo } from '../database/schemas/shipment.schema';
import { ShipmentStatus } from '../data/store/store.interface';
import { CreateShipmentDto } from './dto/create-shipment.dto';

const createMockDoc = () => ({
  _id: '507f1f77bcf86cd799439011',
  carrier: 'FedEx',
  eta: new Date(),
  pallets: 5,
  dock: 'Dock-A',
  status: ShipmentStatus.Scheduled,
  createdAt: new Date(),
  updatedAt: new Date(),
});

function createMockShipmentModel() {
  const chain = {
    sort: jest.fn().mockReturnThis(),
    lean: jest.fn().mockReturnThis(),
    exec: jest.fn(),
  };
  return {
    find: jest.fn().mockReturnValue(chain),
    findById: jest.fn().mockReturnValue({ exec: jest.fn() }),
    findByIdAndUpdate: jest.fn().mockReturnValue({ exec: jest.fn() }),
    findByIdAndDelete: jest.fn().mockReturnValue({ exec: jest.fn() }),
    prototype: {},
  };
}

describe('ShipmentsService', () => {
  let service: ShipmentsService;
  let mockShipmentModel: ReturnType<typeof createMockShipmentModel>;

  const mockWs = {
    emitShipmentCreated: jest.fn(),
    emitShipmentUpdated: jest.fn(),
    emitShipmentDeleted: jest.fn(),
  };

  beforeEach(async () => {
    mockShipmentModel = createMockShipmentModel();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShipmentsService,
        {
          provide: getModelToken(ShipmentMongo.name),
          useValue: mockShipmentModel,
        },
        {
          provide: WebsocketsGateway,
          useValue: mockWs,
        },
      ],
    }).compile();

    service = module.get<ShipmentsService>(ShipmentsService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findById', () => {
    it('should throw NotFoundException when not found', async () => {
      mockShipmentModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      await expect(service.findById('none')).rejects.toThrow(NotFoundException);
    });

    it('should return shipment when found', async () => {
      const doc = createMockDoc();
      const mockDoc = { toObject: () => doc, ...doc };
      mockShipmentModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockDoc),
      });
      const result = await service.findById('507f1f77bcf86cd799439011');
      expect(result.carrier).toBe('FedEx');
      expect(result.pallets).toBe(5);
    });
  });

  describe('create', () => {
    it('should create shipment and emit event', async () => {
      const dto: CreateShipmentDto = {
        carrier: 'FedEx',
        eta: '2025-12-31T12:00:00Z',
        pallets: 5,
        dock: 'Dock-A',
        status: ShipmentStatus.Scheduled,
      };
      const saved = createMockDoc();
      const MockModel = function (this: Record<string, unknown>) {
        Object.assign(this, saved);
        this.save = jest.fn().mockResolvedValue(saved);
        return this;
      } as unknown as ReturnType<typeof createMockShipmentModel>;
      Object.assign(MockModel, createMockShipmentModel());

      const module2 = await Test.createTestingModule({
        providers: [
          ShipmentsService,
          { provide: getModelToken(ShipmentMongo.name), useValue: MockModel },
          { provide: WebsocketsGateway, useValue: mockWs },
        ],
      }).compile();
      const svc = module2.get<ShipmentsService>(ShipmentsService);
      const result = await svc.create(dto);
      expect(result.carrier).toBe('FedEx');
      expect(result.pallets).toBe(5);
      expect(mockWs.emitShipmentCreated).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should throw NotFoundException when not found', async () => {
      mockShipmentModel.findByIdAndDelete.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      await expect(service.delete('none')).rejects.toThrow(NotFoundException);
    });

    it('should delete and emit when found', async () => {
      mockShipmentModel.findByIdAndDelete.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ _id: '1' }),
      });
      await service.delete('1');
      expect(mockWs.emitShipmentDeleted).toHaveBeenCalledWith('1');
    });
  });
});
