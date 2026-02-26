import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { UsersService } from './users.service';
import { UserMongo } from '../database/schemas/user.schema';

describe('UsersService', () => {
  let service: UsersService;

  const mockUserModel = {
    findOne: jest.fn().mockReturnValue({
      lean: jest.fn().mockReturnValue({ exec: jest.fn() }),
    }),
    findById: jest.fn().mockReturnValue({
      lean: jest.fn().mockReturnValue({ exec: jest.fn() }),
    }),
    countDocuments: jest
      .fn()
      .mockReturnValue({ exec: jest.fn().mockResolvedValue(1) }),
    insertMany: jest.fn().mockResolvedValue([]),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getModelToken(UserMongo.name),
          useValue: mockUserModel,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findByUsername', () => {
    it('should find admin user', async () => {
      mockUserModel.findOne.mockReturnValue({
        lean: () => ({
          exec: () =>
            Promise.resolve({
              _id: '1',
              username: 'admin',
              passwordHash: 'hash',
              role: 'admin',
            }),
        }),
      });
      const user = await service.findByUsername('admin');
      expect(user).toBeDefined();
      expect(user?.username).toBe('admin');
      expect(user?.role).toBe('admin');
    });

    it('should find viewer user', async () => {
      mockUserModel.findOne.mockReturnValue({
        lean: () => ({
          exec: () =>
            Promise.resolve({
              _id: '2',
              username: 'viewer',
              passwordHash: 'hash',
              role: 'viewer',
            }),
        }),
      });
      const user = await service.findByUsername('viewer');
      expect(user).toBeDefined();
      expect(user?.username).toBe('viewer');
      expect(user?.role).toBe('viewer');
    });

    it('should return undefined for unknown user', async () => {
      mockUserModel.findOne.mockReturnValue({
        lean: () => ({ exec: () => Promise.resolve(null) }),
      });
      const user = await service.findByUsername('unknown');
      expect(user).toBeUndefined();
    });
  });
});
