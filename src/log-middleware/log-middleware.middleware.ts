import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response,   } from 'express';

@Injectable()
export class LogMiddlewareMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTPP');

  use(req: Request, res: Response, next : NextFunction){
    const { method, originalUrl, ip } = req;
    const userAgent = req.get('user-agent') || '';
    const starTime = Date.now();

    res.on('finish', () => {
      const { statusCode } = res;
      const contentLength = res.get('content-length');
      const responseTime = Date.now() - starTime;

      this.logger.log(
        `${method} ${originalUrl} ${statusCode} ${contentLength || 0} - ${responseTime}ms ${userAgent} ${ip}`,
      );
    });

    next();
  }
}
