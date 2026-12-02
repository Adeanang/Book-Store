import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { map, Observable } from 'rxjs';

// define standard response interface
export interface StadardResponse<T> {
  success: boolean;
  message: string;
  statusCode: number;
  data: T;
  timestamp: string;
}

function getSuccessMessage(method: string, statusCode: number): string {
  if (statusCode === HttpStatus.CREATED || method === 'POST') {
    return 'Data berhasil dibuat';
  }
  if (method === 'PATCH' || method === 'PUT') {
    return 'Data berhasil diperbarui';
  }
  if (method === 'DELETE') {
    return 'Data berhasil dihapus';
  }
  return 'Data berhasil diambil';
}

@Injectable()
export class TrasformResponseInterceptor<T>
  implements NestInterceptor<T, StadardResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<StadardResponse<T>> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest<Request>();
    const response = httpContext.getResponse<Response>();

    return next.handle().pipe(
      map((data) => {
        const statusCode = response.statusCode;
        return {
          success: true,
          message: getSuccessMessage(request.method, statusCode),
          statusCode,
          data: data ?? null,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
