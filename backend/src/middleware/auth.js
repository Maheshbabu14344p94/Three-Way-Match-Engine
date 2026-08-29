import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function requireAuth(req, _res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token || token !== env.authToken) {
    return next(new AppError('Authentication required', 401, 'unauthorized'));
  }
  next();
}
