import type { NextFunction, Request, Response } from 'express';

export const CLIENT_IP_HEADER = 'x-client-ip';

/**
 * Menimpa header dengan IP yang sudah diperiksa Express, jadi pengunjung tidak
 * bisa memalsukan IP untuk lolos dari pembatasan. Di belakang proxy, isi TRUST_PROXY.
 */
export function clientIp(req: Request, _res: Response, next: NextFunction) {
  req.headers[CLIENT_IP_HEADER] = (req.ip ?? '').replace(/^::ffff:/, '');
  next();
}
