import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { WebsocketsGateway } from '../websockets/websockets.gateway';
import { OrderMongo } from '../database/schemas/order.schema';
import { OrderStatus } from '../data/store/store.interface';
import { CreateOrderDto } from './dto/create-order.dto';

const createMockDoc = (overrides: Record<string, unknown> = {}) => ({
  _id: '507f1f77bcf86cd799439011',
  status: OrderStatus.Picking,
  units: 10,
  lineItems: [{ item: 'SKU-1', quantity: 10 }],
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

function createMockOrderModel() {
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

function createMockOrderModelWithConstructor(dto: CreateOrderDto) {
  const chain = {
    sort: jest.fn().mockReturnThis(),
    lean: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue([]),
  };
  const saved = {
    _id: 'new-id',
    status: dto.status,
    units: dto.units,
    lineItems: dto.lineItems,
    createdAt: new Date(),
    updatedAt: new Date(),
    toObject: () => saved,
  };
  const Model = function (
    this: { save: jest.Mock } & typeof saved,
    data: unknown,
  ) {
    Object.assign(this, data, saved);
    this.save = jest.fn().mockResolvedValue(saved);
    return this;
  } as unknown as {
    find: jest.Mock;
    findById: jest.Mock;
    findByIdAndUpdate: jest.Mock;
    findByIdAndDelete: jest.Mock;
  };
  Model.find = jest.fn().mockReturnValue(chain);
  Model.findById = jest
    .fn()
    .mockReturnValue({ exec: () => Promise.resolve(null) });
  Model.findByIdAndUpdate = jest
    .fn()
    .mockReturnValue({ exec: () => Promise.resolve(null) });
  Model.findByIdAndDelete = jest
    .fn()
    .mockReturnValue({ exec: () => Promise.resolve(null) });
  return Model;
}

describe('OrdersService', () => {
  let service: OrdersService;
  let mockOrderModel: ReturnType<typeof createMockOrderModel>;

  const mockWs = {
    emitOrderCreated: jest.fn(),
    emitOrderUpdated: jest.fn(),
    emitOrderDeleted: jest.fn(),
  };

  beforeEach(async () => {
    mockOrderModel = createMockOrderModel();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: getModelToken(OrderMongo.name),
          useValue: mockOrderModel,
        },
        {
          provide: WebsocketsGateway,
          useValue: mockWs,
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all orders', async () => {
      const docs = [createMockDoc()];
      (mockOrderModel.find().sort().lean().exec as jest.Mock).mockResolvedValue(
        docs,
      );
      const result = await service.findAll();
      expect(result).toHaveLength(1);
      expect(result[0].id).toBeDefined();
      expect(result[0].status).toBe(OrderStatus.Picking);
    });
  });

  describe('findById', () => {
    it('should return order when found', async () => {
      const doc = createMockDoc();
      const mockDoc = { toObject: () => doc, ...doc };
      mockOrderModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockDoc),
      });
      const result = await service.findById('507f1f77bcf86cd799439011');
      expect(result.status).toBe(OrderStatus.Picking);
      expect(result.units).toBe(10);
    });

    it('should throw NotFoundException when not found', async () => {
      mockOrderModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      await expect(service.findById('none')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create order and emit event', async () => {
      const dto: CreateOrderDto = {
        status: OrderStatus.Picking,
        units: 10,
        lineItems: [{ item: 'SKU-1', quantity: 10 }],
      };
      const MockModel = createMockOrderModelWithConstructor(dto);
      const module2 = await Test.createTestingModule({
        providers: [
          OrdersService,
          { provide: getModelToken(OrderMongo.name), useValue: MockModel },
          { provide: WebsocketsGateway, useValue: mockWs },
        ],
      }).compile();
      const svc = module2.get<OrdersService>(OrdersService);
      const result = await svc.create(dto);
      expect(result).toBeDefined();
      expect(result.status).toBe(OrderStatus.Picking);
      expect(result.units).toBe(10);
      expect(mockWs.emitOrderCreated).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should throw NotFoundException when not found', async () => {
      mockOrderModel.findByIdAndDelete.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      await expect(service.delete('none')).rejects.toThrow(NotFoundException);
    });

    it('should delete and emit when found', async () => {
      mockOrderModel.findByIdAndDelete.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ _id: '1' }),
      });
      await service.delete('1');
      expect(mockWs.emitOrderDeleted).toHaveBeenCalledWith('1');
    });
  });
});
