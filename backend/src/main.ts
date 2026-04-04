import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ─── FIX 4: Log every inbound request, including /webhooks ───────────────
  // Previously only /media and /conversations were logged, making it
  // impossible to confirm whether YCloud requests were arriving at all.
  app.use((req: any, _res: any, next: any) => {
    console.log(`▶ ${req.method} ${req.url} | ct=${req.headers['content-type']?.slice(0, 60)}`);
    next();
  });

  // ─── FIX 2: Global prefix — webhook URL must include this ─────────────────
  // YCloud webhook URL: POST https://<domain>/api/nina/webhooks/ycloud
  // Meta  webhook URL: POST https://<domain>/api/nina/webhooks/meta/:botId
  app.setGlobalPrefix('api/nina');

  // ─── FIX 3: Global exception filter ──────────────────────────────────────
  // Without this, unhandled exceptions return raw 500 responses.
  // YCloud interprets 5xx as a delivery failure and may disable the endpoint.
  app.useGlobalFilters(new AllExceptionsFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  );

  // ─── FIX 5: CORS — allow all headers ─────────────────────────────────────
  // YCloud (and other providers) may send custom headers such as
  // X-YCloud-Signature. The previous allowedHeaders whitelist was too
  // narrow and could cause proxies/gateways to reject such requests.
  app.enableCors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: '*',
  });

  const port = process.env.PORT_SERVER || 4000;
  await app.listen(port);
  console.log(`🚀 Server running on port ${port}`);
}

bootstrap();
