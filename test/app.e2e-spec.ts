import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { OrderStatus, ShipmentStatus } from '../src/data/store/store.interface';

interface LoginResponse {
  access_token: string;
  user: { id: string; username: string; role: string };
}

interface OrderResponse {
  id: string;
  status: OrderStatus;
  units: number;
}

interface ShipmentResponse {
  id: string;
  carrier: string;
}

interface MetricsResponse {
  totalOrdersToday: number;
  totalUnits: number;
  totalPallets: number;
  percentOnTime: number;
}

describe('App (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let viewerToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();

    const adminRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'admin', password: 'admin123' });
    adminToken = (adminRes.body as LoginResponse).access_token;

    const viewerRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'viewer', password: 'viewer123' });
    viewerToken = (viewerRes.body as LoginResponse).access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  it('POST /auth/login returns token', () => {
    return request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'admin', password: 'admin123' })
      .expect(201)
      .expect((res) => {
        const body = res.body as LoginResponse;
        expect(body.access_token).toBeDefined();
        expect(body.user.role).toBe('admin');
      });
  });

  it('GET / without token returns 401', () => {
    return request(app.getHttpServer()).get('/').expect(401);
  });

  it('/ (GET) with auth', () => {
    return request(app.getHttpServer())
      .get('/')
      .set(auth(adminToken))
      .expect(200)
      .expect('Hello World!');
  });

  describe('/orders', () => {
    it('GET /orders without token returns 401', () => {
      return request(app.getHttpServer()).get('/orders').expect(401);
    });

    it('GET /orders with viewer token returns array', () => {
      return request(app.getHttpServer())
        .get('/orders')
        .set(auth(viewerToken))
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('POST /orders with viewer token returns 403', () => {
      return request(app.getHttpServer())
        .post('/orders')
        .set(auth(viewerToken))
        .send({
          status: OrderStatus.Picking,
          units: 10,
          lineItems: [{ item: 'SKU-001', quantity: 10 }],
        })
        .expect(403);
    });

    it('POST /orders with admin token returns 201', () => {
      return request(app.getHttpServer())
        .post('/orders')
        .set(auth(adminToken))
        .send({
          status: OrderStatus.Picking,
          units: 10,
          lineItems: [{ item: 'SKU-001', quantity: 10 }],
        })
        .expect(201)
        .expect((res) => {
          const body = res.body as OrderResponse;
          expect(body.id).toBeDefined();
          expect(body.status).toBe(OrderStatus.Picking);
          expect(body.units).toBe(10);
        });
    });

    it('POST /orders with invalid body returns 400', () => {
      return request(app.getHttpServer())
        .post('/orders')
        .set(auth(adminToken))
        .send({ status: OrderStatus.Picking, units: -1 })
        .expect(400);
    });
  });

  describe('/shipments', () => {
    it('GET /shipments with admin token returns array', () => {
      return request(app.getHttpServer())
        .get('/shipments')
        .set(auth(adminToken))
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('POST /shipments with admin token returns 201', () => {
      return request(app.getHttpServer())
        .post('/shipments')
        .set(auth(adminToken))
        .send({
          carrier: 'FedEx',
          eta: '2025-12-31T12:00:00Z',
          pallets: 5,
          dock: 'Dock-A',
          status: ShipmentStatus.Scheduled,
        })
        .expect(201)
        .expect((res) => {
          const body = res.body as ShipmentResponse;
          expect(body.id).toBeDefined();
          expect(body.carrier).toBe('FedEx');
        });
    });

    it('POST /shipments with viewer token returns 403', () => {
      return request(app.getHttpServer())
        .post('/shipments')
        .set(auth(viewerToken))
        .send({
          carrier: 'UPS',
          eta: '2025-12-31T12:00:00Z',
          pallets: 3,
          dock: 'Dock-B',
          status: ShipmentStatus.Scheduled,
        })
        .expect(403);
    });

    it('POST /shipments with invalid body returns 400', () => {
      return request(app.getHttpServer())
        .post('/shipments')
        .set(auth(adminToken))
        .send({ carrier: 'FedEx', pallets: 0 })
        .expect(400);
    });
  });

  describe('/metrics', () => {
    it('GET /metrics with viewer token returns KPIs structure', () => {
      return request(app.getHttpServer())
        .get('/metrics')
        .set(auth(viewerToken))
        .expect(200)
        .expect((res) => {
          const body = res.body as MetricsResponse;
          expect(body).toHaveProperty('totalOrdersToday');
          expect(body).toHaveProperty('totalUnits');
          expect(body).toHaveProperty('totalPallets');
          expect(body).toHaveProperty('percentOnTime');
          expect(typeof body.totalOrdersToday).toBe('number');
          expect(typeof body.percentOnTime).toBe('number');
        });
    });
  });
});
