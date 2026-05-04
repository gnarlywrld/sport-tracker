import { Router } from 'express';
import multer from 'multer';
import { authMiddleware } from '../middleware/auth';
import { uploadActivity, getActivities, getActivity, deleteActivity } from '../controllers/activityController';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB — typická GPX z Garminu má 2–8 MB, rezerva pro přístroje s hustým vzorkováním
  fileFilter: (_req, file, cb) => {
    if (file.originalname.toLowerCase().endsWith('.gpx') || file.mimetype === 'application/gpx+xml') {
      cb(null, true);
    } else {
      cb(new Error('Jsou povoleny pouze soubory ve formátu GPX'));
    }
  },
});

router.post('/', authMiddleware, upload.single('file'), uploadActivity);
router.get('/', authMiddleware, getActivities);
router.get('/:id', authMiddleware, getActivity);
router.delete('/:id', authMiddleware, deleteActivity);

export default router;
