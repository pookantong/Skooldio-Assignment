import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors(process.env.ALLOW_ORIGIN);
  await app.listen(process.env.PORT ?? 5000);
}
bootstrap();
