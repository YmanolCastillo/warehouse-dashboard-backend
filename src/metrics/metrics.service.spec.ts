import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { MetricsService } from './metrics.service';
import { OrderMongo } from '../database/schemas/order.schema';
import { ShipmentMongo } from '../database/schemas/shipment.schema';

describe('MetricsService', () => {
  let service: MetricsService;

  function createMockModels(orders: unknown[] = [], shipments: unknown[] = []) {
    return {
      orderModel: {
        find: jest.fn().mockReturnValue({
          lean: jest
            .fn()
            .mockReturnValue({ exec: jest.fn().mockResolvedValue(orders) }),
        }),
      },
      shipmentModel: {
        find: jest.fn().mockReturnValue({
          lean: jest
            .fn()
            .mockReturnValue({ exec: jest.fn().mockResolvedValue(shipments) }),
        }),
      },
    };
  }

  beforeEach(async () => {
    const mocks = createMockModels();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MetricsService,
        {
          provide: getModelToken(OrderMongo.name),
          useValue: mocks.orderModel,
        },
        {
          provide: getModelToken(ShipmentMongo.name),
          useValue: mocks.shipmentModel,
        },
      ],
    }).compile();

    service = module.get<MetricsService>(MetricsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getKpis', () => {
    it('should return zeros when empty', async () => {
      const module = await Test.createTestingModule({
        providers: [
          MetricsService,
          {
            provide: getModelToken(OrderMongo.name),
            useValue: { find: () => ({ lean: () => ({ exec: () => [] }) }) },
          },
          {
            provide: getModelToken(ShipmentMongo.name),
            useValue: { find: () => ({ lean: () => ({ exec: () => [] }) }) },
          },
        ],
      }).compile();
      const svc = module.get<MetricsService>(MetricsService);
      const kpis = await svc.getKpis();
      expect(kpis.totalOrdersToday).toBe(0);
      expect(kpis.totalUnits).toBe(0);
      expect(kpis.totalPallets).toBe(0);
      expect(kpis.percentOnTime).toBe(100);
    });

    it('should compute totalUnits from orders', async () => {
      const now = new Date();
      const module = await Test.createTestingModule({
        providers: [
          MetricsService,
          {
            provide: getModelToken(OrderMongo.name),
            useValue: {
              find: () => ({
                lean: () => ({
                  exec: () =>
                    Promise.resolve([
                      { units: 10, createdAt: now },
                      { units: 20, createdAt: now },
                    ]),
                }),
              }),
            },
          },
          {
            provide: getModelToken(ShipmentMongo.name),
            useValue: { find: () => ({ lean: () => ({ exec: () => [] }) }) },
          },
        ],
      }).compile();
      const svc = module.get<MetricsService>(MetricsService);
      const kpis = await svc.getKpis();
      expect(kpis.totalUnits).toBe(30);
    });

    it('should compute totalPallets from shipments', async () => {
      const now = new Date();
      const module = await Test.createTestingModule({
        providers: [
          MetricsService,
          {
            provide: getModelToken(OrderMongo.name),
            useValue: { find: () => ({ lean: () => ({ exec: () => [] }) }) },
          },
          {
            provide: getModelToken(ShipmentMongo.name),
            useValue: {
              find: () => ({
                lean: () => ({
                  exec: () =>
                    Promise.resolve([
                      { pallets: 5, eta: now },
                      { pallets: 10, eta: now },
                    ]),
                }),
              }),
            },
          },
        ],
      }).compile();
      const svc = module.get<MetricsService>(MetricsService);
      const kpis = await svc.getKpis();
      expect(kpis.totalPallets).toBe(15);
    });

    it('should count totalOrdersToday', async () => {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const module = await Test.createTestingModule({
        providers: [
          MetricsService,
          {
            provide: getModelToken(OrderMongo.name),
            useValue: {
              find: () => ({
                lean: () => ({
                  exec: () =>
                    Promise.resolve([
                      { units: 1, createdAt: now },
                      { units: 1, createdAt: yesterday },
                    ]),
                }),
              }),
            },
          },
          {
            provide: getModelToken(ShipmentMongo.name),
            useValue: { find: () => ({ lean: () => ({ exec: () => [] }) }) },
          },
        ],
      }).compile();
      const svc = module.get<MetricsService>(MetricsService);
      const kpis = await svc.getKpis();
      expect(kpis.totalOrdersToday).toBe(1);
    });
  });
});
