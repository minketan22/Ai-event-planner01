import express from 'express';
import auth from '../middleware/auth.js';
import templates, { findTemplate } from '../data/templates.js';

const router = express.Router();
router.use(auth);

function publicTemplate(template) {
  const { aiHints: _aiHints, ...safeTemplate } = template;
  return safeTemplate;
}

router.get('/', (_req, res) => res.json(templates.map(publicTemplate)));

router.get('/:id', (req, res) => {
  const template = findTemplate(req.params.id);
  if (!template) return res.status(404).json({ message: 'Template not found' });
  return res.json(publicTemplate(template));
});

export default router;
