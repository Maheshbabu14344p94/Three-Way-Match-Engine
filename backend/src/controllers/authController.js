import { env } from '../config/env.js';

export function login(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ success: false, error: { code: 'missing_credentials', message: 'Username and password are required' } });
  return res.json({ success: true, token: env.authToken, user: { username } });
}
