import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { AppModule } from '../src/app.module.js';

let cachedHandler: ((req: IncomingMessage, res: ServerResponse) => void) | undefined;

async function getHandler() {
  if (cachedHandler) {
    return cachedHandler;
  }

  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: ['http://localhost:5173', 'https://factory-flow-lake.vercel.app'],
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Factory Flow API')
    .setDescription('Factory Flow Backend API documentation')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, documentFactory, {
    customCssUrl: 'https://unpkg.com/swagger-ui-dist@5/swagger-ui.css',
    customJs: [
      'https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js',
      'https://unpkg.com/swagger-ui-dist@5/swagger-ui-standalone-preset.js',
    ],
  });

  await app.init();
  cachedHandler = app.getHttpAdapter().getInstance();
  return cachedHandler!;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const expressApp = await getHandler();
  return expressApp(req, res);
}
