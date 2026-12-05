import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ِ Project Description
  app.setGlobalPrefix('api/v1');

  await app.listen(process.env.PORT ?? 3000);
}
// Error handling while starting the application
await bootstrap().catch((error) => {
  console.error('Error starting the application:', error);
  process.exit(1);
});
