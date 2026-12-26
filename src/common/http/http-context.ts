import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request, Response } from 'express';

/** Permintaan dan respons yang sedang berjalan, untuk diteruskan ke service. */
export interface HttpContext {
  req: Request;
  res: Response;
}

/** Tidak seperti @Res(), jawaban tetap dikirim oleh NestJS. */
export const Http = createParamDecorator(
  (_: unknown, context: ExecutionContext): HttpContext => {
    const http = context.switchToHttp();
    return { req: http.getRequest(), res: http.getResponse() };
  },
);
