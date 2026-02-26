import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import type { User } from './user.interface';
import { UserMongo } from '../database/schemas/user.schema';

const SALT_ROUNDS = 10;

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectModel(UserMongo.name) private readonly userModel: Model<UserMongo>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureDemoUsers();
  }

  private async ensureDemoUsers(): Promise<void> {
    const existing = await this.userModel.countDocuments().exec();
    if (existing > 0) return;

    const adminHash = await bcrypt.hash('admin123', SALT_ROUNDS);
    const viewerHash = await bcrypt.hash('viewer123', SALT_ROUNDS);

    await this.userModel.insertMany([
      { username: 'admin', passwordHash: adminHash, role: 'admin' },
      { username: 'viewer', passwordHash: viewerHash, role: 'viewer' },
    ]);
  }

  async findByUsername(username: string): Promise<User | undefined> {
    const doc = await this.userModel.findOne({ username }).lean().exec();
    if (!doc) return undefined;
    return {
      id: String(doc._id),
      username: doc.username,
      passwordHash: doc.passwordHash,
      role: doc.role,
    };
  }

  async findById(id: string): Promise<User | undefined> {
    const doc = await this.userModel.findById(id).lean().exec();
    if (!doc) return undefined;
    return {
      id: String(doc._id),
      username: doc.username,
      passwordHash: doc.passwordHash,
      role: doc.role,
    };
  }
}
