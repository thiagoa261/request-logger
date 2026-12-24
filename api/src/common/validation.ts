import {
  BadRequestException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';

type Issues = Parameters<
  NonNullable<
    NonNullable<
      ConstructorParameters<typeof StandardSchemaValidationPipe>[0]
    >['exceptionFactory']
  >
>[0];

export const createValidationPipe = () =>
  new StandardSchemaValidationPipe({
    exceptionFactory: (issues: Issues) =>
      new BadRequestException({
        message: 'Dados inválidos',
        errors: issues.map(({ path, message }) => ({
          path: (path ?? [])
            .map((part) => String(typeof part === 'object' ? part.key : part))
            .join('.'),
          message,
        })),
      }),
  });
