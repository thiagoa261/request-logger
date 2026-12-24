import { HttpException, HttpStatus } from '@nestjs/common';
import { type ErrorRequestHandler, json } from 'express';

const translateError: ErrorRequestHandler = (error, _req, _res, next) => {
  const status = Number(error?.status) || HttpStatus.BAD_REQUEST;
  const message =
    status === HttpStatus.PAYLOAD_TOO_LARGE
      ? 'Body grande demais'
      : 'JSON inválido';
  next(new HttpException(message, status));
};

export const jsonBody = () => [json({ limit: '1mb' }), translateError];
