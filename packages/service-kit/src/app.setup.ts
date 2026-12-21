import { NestFactory } from "@nestjs/core";
import { type INestApplication, type Type, ValidationPipe } from "@nestjs/common";
import { PrismaErrorFilter } from "./common/prisma-error.filter";

// Money is BigInt in the database. VND amounts stay far below 2^53, so the API
// sends them as JSON numbers; anything larger is a bug and must not be rounded.
(BigInt.prototype as unknown as { toJSON: () => number }).toJSON = function (this: bigint) {
  const n = Number(this);
  if (!Number.isSafeInteger(n)) throw new Error(`BigInt out of JSON range: ${this}`);
  return n;
};

export function configureApp(app: INestApplication) {
  app.setGlobalPrefix("api");
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new PrismaErrorFilter());
}

/** Starts one service on its own port; every service shares the /api prefix. */
export async function bootstrap(module: Type, portVar: string, defaultPort: number) {
  const app = await NestFactory.create(module);
  configureApp(app);
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:3001" });
  await app.listen(Number(process.env[portVar] ?? defaultPort));
}
