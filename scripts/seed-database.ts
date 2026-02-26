/**
 * Fill MongoDB with seed data.
 * Run: yarn db:seed
 *
 * Clears orders and shipments, then inserts fresh data.
 * Users (admin/viewer) are preserved.
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { SeedService } from '../src/data/seed/seed.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'warn', 'error'],
  });
  const seedService = app.get(SeedService);
  await seedService.fillDatabase();
  await app.close();
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
