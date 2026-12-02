import { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { TrasformResponseInterceptor } from './interceptors.interceptor.js';

describe('TrasformResponseInterceptor', () => {
  it('should be defined', () => {
    expect(new TrasformResponseInterceptor()).toBeDefined();
  });

  it('should wrap response with success, message, statusCode, data, and timestamp', async () => {
    const interceptor = new TrasformResponseInterceptor();
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'POST' }),
        getResponse: () => ({ statusCode: 201 }),
      }),
    } as unknown as ExecutionContext;

    const next: CallHandler = {
      handle: () => of({ id: '1', title: 'Clean Code' }),
    };

    const result = await lastValueFrom(interceptor.intercept(context, next));
    expect(result.success).toBe(true);
    expect(result.message).toBe('Data berhasil dibuat');
    expect(result.statusCode).toBe(201);
    expect(result.data).toEqual({ id: '1', title: 'Clean Code' });
    expect(typeof result.timestamp).toBe('string');
  });
});
