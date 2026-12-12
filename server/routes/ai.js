import express from 'express';
import rateLimit from 'express-rate-limit';
import auth from '../middleware/auth.js';
import { generatePlan } from '../services/ai.js';
import { findTemplate } from '../data/templates.js';

const router = express.Router();
const planLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, keyGenerator: (req) => req.userId });

router.post('/plan', auth, planLimiter, async (req, res) => {
  const { eventType, guestCount, budget, location, vibe, date, templateId } = req.body;
  if (!eventType?.trim()) return res.status(400).json({ message: 'eventType is required' });
  if (!Number.isFinite(Number(guestCount)) || Number(guestCount) <= 0) return res.status(400).json({ message: 'guestCount must be a positive number' });
  if (!Number.isFinite(Number(budget)) || Number(budget) <= 0) return res.status(400).json({ message: 'budget must be a positive number' });
  const template = templateId ? findTemplate(templateId) : undefined;
  if (templateId && !template) return res.status(400).json({ message: 'Unknown templateId' });

  try {
    const plan = await generatePlan({ eventType: eventType.trim(), guestCount: Number(guestCount), budget: Number(budget), location: location?.trim() || '', vibe: vibe?.trim() || '', date: date || '', templateId, template });
    return res.json(plan);
  } catch (error) {
    console.error('AI plan generation failed:', error.message);
    return res.status(502).json({ message: `Unable to generate event plan: ${error.message}` });
  }
});

export default router;
