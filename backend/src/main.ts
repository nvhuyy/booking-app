import 'reflect-metadata'; // TODO: learn
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';

import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // phải cài class-transformer vì ValidationPipe sd ngầm
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.use(cookieParser());

  const frontendUrl = configService.get<string>('FRONTEND_URL') ?? 'http://localhost:3001';
  app.enableCors({
    origin: frontendUrl, // TODO: learn
    credentials: true,
  });
  app.setGlobalPrefix('api');

  const config = new DocumentBuilder()
    .setTitle('Booking App API')
    .setVersion('1.0')
    .addBearerAuth( // cấu hìh cho nút Authorize
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'access-token', // định danh của option này, cần truyền vào @ApiBearerAuth()
    )
    .addCookieAuth('refreshToken', {
      type: 'apiKey',
      in: 'cookie',
      name: 'refreshToken',
    })
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    operationIdFactory: (controllerKey: string, methodKey: string) => {
      // bỏ hậu tố "Controller" -> "authRegister"
      const cleanController = controllerKey.replace(/Controller$/, '');
      return `${cleanController}_${methodKey}`;
    },
  });
  SwaggerModule.setup('docs', app, document, { // mặc định: ui thì /docs, json thì /docs-json
    swaggerOptions: { persistAuthorization: true }, // giữ token sau khi reload
  });

  const port = configService.getOrThrow<number>('BE_PORT');
  await app.listen(port);
}
await bootstrap();
