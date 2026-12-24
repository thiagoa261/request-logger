import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import { map, type Observable } from 'rxjs';
import { ResponseMessage } from './response-message.decorator.js';

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const response = context.switchToHttp().getResponse<Response>();
    const message =
      this.reflector.get(ResponseMessage, context.getHandler()) ?? 'OK';

    return next.handle().pipe(
      map((data: unknown) =>
        data instanceof StreamableFile
          ? data
          : ({
              status: response.statusCode,
              message,
              data: data ?? null,
            } satisfies ApiResponse<unknown>),
      ),
    );
  }
}
