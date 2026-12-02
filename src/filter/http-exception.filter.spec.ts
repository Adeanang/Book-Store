import { ArgumentsHost, BadRequestException, NotFoundException } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter.js';

describe('HttpExceptionFilter', () => {
  const createHost = (url = '/books/99') => {
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ originalUrl: url, url }),
      }),
    } as unknown as ArgumentsHost;
    return { host, status, json };
  };

  it('should format NotFoundException consistently', () => {
    const filter = new HttpExceptionFilter();
    const { host, status, json } = createHost('/books/99');

    filter.catch(new NotFoundException('Book #99 not found'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Book #99 not found',
        error: 'Not Found',
        statusCode: 404,
        path: '/books/99',
        timestamp: expect.any(String),
      }),
    );
  });

  it('should preserve array messages from ValidationPipe', () => {
    const filter = new HttpExceptionFilter();
    const { host, status, json } = createHost('/books');

    filter.catch(
      new BadRequestException(['Judul harus diisi', 'ISBN harus diisi']),
      host,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: ['Judul harus diisi', 'ISBN harus diisi'],
        error: 'Bad Request',
        statusCode: 400,
        path: '/books',
      }),
    );
  });
});
