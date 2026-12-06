import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object' && 'message' in body) {
        message = (body as any).message;
      } else {
        message = exception.message;
      }
    } else if (exception && typeof exception === 'object' && 'code' in exception) {
      const code = String((exception as any).code);
      if (code === 'P2002') {
        status = HttpStatus.CONFLICT;
        message = 'A record with this unique value already exists';
      } else if (code === 'P2003') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Invalid referenced record ID';
      } else if (code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        message = 'Requested record was not found';
      } else {
        this.logger.error(`Unhandled error code ${code} on ${request?.url}`);
      }
    } else {
      this.logger.error(
        `Unhandled exception on ${request?.method} ${request?.url}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(status).json({
      statusCode: status,
      message,
      path: request?.url || '',
      timestamp: new Date().toISOString(),
    });
  }
}
