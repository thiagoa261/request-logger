import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { Response } from 'express';
import type { ApiResponse } from './response.interceptor.js';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const body = this.toBody(exception);

    if (body.status >= 500) {
      this.logger.error(
        exception instanceof Error ? exception.stack : exception,
      );
    }
    if (response.headersSent) {
      response.destroy();
      return;
    }
    response.status(body.status).json(body);
  }

  private toBody(exception: unknown): ApiResponse<unknown> {
    if (exception instanceof HttpException) {
      const errors = (exception.getResponse() as { errors?: unknown }).errors;
      return {
        status: exception.getStatus(),
        message: this.messageOf(exception),
        data: errors ? { errors } : null,
      };
    }
    return { status: 500, message: 'Erro interno', data: null };
  }

  private messageOf(exception: HttpException): string {
    const isUnknownRoute =
      exception instanceof NotFoundException &&
      /^Cannot [A-Z-]+ \//.test(exception.message);
    return isUnknownRoute ? 'Rota não encontrada' : exception.message;
  }
}
