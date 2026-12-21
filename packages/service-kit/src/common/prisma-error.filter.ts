import { type ArgumentsHost, Catch, ConflictException, type ExceptionFilter, NotFoundException } from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";
import { Prisma } from "../generated/prisma/client";

/** Turns unique-constraint and not-found errors from Prisma into 409 and 404. */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaErrorFilter extends BaseExceptionFilter implements ExceptionFilter {
  override catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    const http =
      error.code === "P2002"
        ? new ConflictException("Bản ghi đã tồn tại (trùng mã hoặc số).")
        : error.code === "P2025"
          ? new NotFoundException()
          : null;
    if (!http) return super.catch(error, host);
    response.status(http.getStatus()).json(http.getResponse());
  }
}
