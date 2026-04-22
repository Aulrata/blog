import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { AbstractHttpAdapter, BaseExceptionFilter } from '@nestjs/core';
import { Request, Response } from 'express';

@Catch()
export class ApiExceptionFilter extends BaseExceptionFilter {
  constructor(applicationRef?: AbstractHttpAdapter) {
    super(applicationRef);
  }

  override catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    if (!req.originalUrl.startsWith('/api')) {
      super.catch(exception, host);
      return;
    }

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let error = 'Internal Server Error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      if (status === HttpStatus.NOT_MODIFIED) {
        res.status(HttpStatus.NOT_MODIFIED).end();
        return;
      }
      const response = exception.getResponse();
      if (typeof response === 'string') {
        message = response;
      } else if (typeof response === 'object' && response !== null) {
        const responseBody = response as {
          message?: string | string[];
          error?: string;
        };
        message = responseBody.message ?? message;
        error = responseBody.error ?? error;
      }
    }

    res.status(status).json({
      statusCode: status,
      error,
      message,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
    });
  }
}
