import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import type { UserRole } from '../../users/user.interface';

export type UserDocument = UserMongo & Document;

@Schema({ timestamps: true })
export class UserMongo {
  @Prop({ required: true, unique: true })
  username!: string;

  @Prop({ required: true })
  passwordHash!: string;

  @Prop({ required: true, enum: ['viewer', 'admin'], type: String })
  role!: UserRole;
}

export const UserSchema = SchemaFactory.createForClass(UserMongo);

UserSchema.set('toJSON', {
  virtuals: true,
  transform: (
    _doc: unknown,
    ret: { _id?: unknown; __v?: unknown; passwordHash?: unknown; id?: string },
  ) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  },
});
