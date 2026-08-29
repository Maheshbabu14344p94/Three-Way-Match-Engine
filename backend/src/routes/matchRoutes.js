import { Router } from 'express';
import { asyncHandler } from '../utils/errors.js';
import { getMatch, getSummary } from '../controllers/matchController.js';

const router = Router();
router.get('/match/:poNumber', asyncHandler(getMatch));
router.get('/summary/:poNumber', asyncHandler(getSummary));
export default router;
