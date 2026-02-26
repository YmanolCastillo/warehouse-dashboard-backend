import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import configuration from '../config/configuration';
import { OrderMongo, OrderSchema } from './schemas/order.schema';
import { ShipmentMongo, ShipmentSchema } from './schemas/shipment.schema';
import { UserMongo, UserSchema } from './schemas/user.schema';

const config = configuration();

@Module({
  imports: [
    MongooseModule.forRoot(config.mongodb.uri),
    MongooseModule.forFeature([
      { name: OrderMongo.name, schema: OrderSchema },
      { name: ShipmentMongo.name, schema: ShipmentSchema },
      { name: UserMongo.name, schema: UserSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class DatabaseModule {}
