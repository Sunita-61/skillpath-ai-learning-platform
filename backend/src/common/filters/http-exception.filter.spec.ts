import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { AllExceptionsFilter } from './http-exception.filter';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let statusMock: jest.Mock;
  let jsonMock: jest.Mock;
  let hostMock: ArgumentsHost;

  beforeEach(() => {
    filter = new AllExceptionsFilter();
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    hostMock = {
      switchToHttp: () => ({
        getResponse: () => ({ status: statusMock }),
        getRequest: () => ({ url: '/api/test', method: 'POST' }),
      }),
    } as unknown as ArgumentsHost;
  });

  it('maps Prisma P2002 unique constraint error to 409 Conflict without leaking internals', () => {
    filter.catch({ code: 'P2002', message: 'Raw SQL unique constraint detail' }, hostMock);
    expect(statusMock).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        message: 'A record with this unique value already exists',
        path: '/api/test',
      }),
    );
  });

  it('maps Prisma P2003 foreign key error to 400 Bad Request', () => {
    filter.catch({ code: 'P2003' }, hostMock);
    expect(statusMock).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400, message: 'Invalid referenced record ID' }),
    );
  });

  it('maps Prisma P2025 not found error to 404 Not Found', () => {
    filter.catch({ code: 'P2025' }, hostMock);
    expect(statusMock).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404 }),
    );
  });

  it('sanitizes generic unexpected errors to 500 without exposing stack traces', () => {
    filter.catch(new Error('SENSITIVE_DB_CONNECTION_STRING'), hostMock);
    expect(statusMock).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    const payload = jsonMock.mock.calls[0][0];
    expect(payload.statusCode).toBe(500);
    expect(payload.message).toBe('Internal server error');
    expect(JSON.stringify(payload)).not.toContain('SENSITIVE_DB_CONNECTION_STRING');
  });

  it('preserves standard NestJS HttpException status and message', () => {
    filter.catch(new HttpException('Forbidden resource', HttpStatus.FORBIDDEN), hostMock);
    expect(statusMock).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, message: 'Forbidden resource' }),
    );
  });
});
