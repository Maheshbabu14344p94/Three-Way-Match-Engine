import { Router } from 'express';
import { asyncHandler } from '../utils/errors.js';
import { create, get, list, remove, update } from '../controllers/skuController.js';

const router = Router();
router.get('/', asyncHandler(list));
router.post('/', asyncHandler(create));
router.get('/:id', asyncHandler(get));
router.patch('/:id', asyncHandler(update));
router.delete('/:id', asyncHandler(remove));
export default router;
