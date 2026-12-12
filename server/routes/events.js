import express from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import Event from '../models/Event.js';
import auth from '../middleware/auth.js';
import { generateJSON } from '../services/ai.js';
import { getWeather } from '../services/weather.js';

const router = express.Router();
router.use(auth);
const weatherAdviceLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, keyGenerator: (req) => req.userId });

function validId(id) {
  return mongoose.isValidObjectId(id);
}

function validateEvent(body) {
  if (!body.title?.trim() || !body.description?.trim() || !body.location?.trim()) return 'Title, description, and location are required';
  if (!Number.isFinite(Number(body.budget)) || Number(body.budget) < 0) return 'Budget must be a non-negative number';
  if (!Number.isInteger(Number(body.guestCount)) || Number(body.guestCount) < 1) return 'Guest count must be a positive integer';
  return null;
}

function validateExpense(body) {
  if (!body.category?.trim()) return 'Expense category is required';
  if (!Number.isFinite(Number(body.amount)) || Number(body.amount) <= 0) return 'Expense amount must be a positive number';
  if (body.date && Number.isNaN(new Date(body.date).getTime())) return 'Expense date must be valid';
  return null;
}

function roundMoney(value) {
  return Number(Number(value || 0).toFixed(2));
}

function spendingStatus(percentUsed) {
  if (percentUsed > 100) return 'over';
  if (percentUsed >= 80) return 'warning';
  return 'ok';
}

function categoryPercent(spent, planned) {
  return planned > 0 ? roundMoney((spent / planned) * 100) : 0;
}

function validateWeatherAdvice(advice) {
  if (!advice || !['low', 'medium', 'high'].includes(advice.riskLevel)) return false;
  if (typeof advice.summary !== 'string' || !advice.summary.trim() || typeof advice.backupPlan !== 'string' || !advice.backupPlan.trim()) return false;
  if (!Array.isArray(advice.risks) || advice.risks.some((item) => typeof item !== 'string')) return false;
  if (!Array.isArray(advice.timingSuggestions) || advice.timingSuggestions.some((item) => typeof item?.original !== 'string' || typeof item?.suggested !== 'string' || typeof item?.reason !== 'string')) return false;
  if (!Array.isArray(advice.checklistAdditions) || advice.checklistAdditions.some((item) => typeof item !== 'string')) return false;
  return true;
}

async function weatherForEvent(event, res) {
  try {
    const weather = await getWeather(event);
    if (!weather) {
      res.status(422).json({ message: "Couldn't find that location, try 'City, State'" });
      return null;
    }
    return weather;
  } catch (error) {
    res.status(error.status || 502).json({ message: error.message || 'Unable to retrieve weather for this event.' });
    return null;
  }
}

async function ensurePublicToken(event) {
  if (event.publicToken) return event;
  event.publicToken = crypto.randomBytes(18).toString('hex');
  await event.save();
  return event;
}

router.get('/', async (req, res) => {
  const events = await Event.find({ owner: req.userId }).sort({ createdAt: -1 });
  await Promise.all(events.map(ensurePublicToken));
  return res.json(events);
});

router.get('/:id/weather', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
  const event = await Event.findOne({ _id: req.params.id, owner: req.userId });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  if (!event.date || !event.location?.trim()) return res.status(400).json({ message: 'Add an event date and location to check the weather.' });
  const weather = await weatherForEvent(event, res);
  if (!weather) return;
  return res.json(weather);
});

router.post('/:id/weather-advice', weatherAdviceLimiter, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
  const event = await Event.findOne({ _id: req.params.id, owner: req.userId });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  if (!event.date || !event.location?.trim()) return res.status(400).json({ message: 'Add an event date and location to generate weather advice.' });

  const weather = await weatherForEvent(event, res);
  if (!weather) return;

  const system = `You are an event-planning assistant. Treat the supplied weather facts as authoritative. Never invent, alter, or infer forecast numbers or conditions that are not present in those facts. Recommendations may be practical, but distinguish them from weather facts. ${weather.mode === 'seasonal-estimate' ? 'This is a seasonal estimate based on the same date last year; clearly state that it is approximate and not a forecast.' : 'This is a forecast for the event date.'} Return only valid JSON matching exactly this shape: {"riskLevel":"low|medium|high","summary":string,"risks":[string],"backupPlan":string,"timingSuggestions":[{"original":string,"suggested":string,"reason":string}],"checklistAdditions":[string]}. riskLevel must be exactly one of "low", "medium", or "high".`;
  const user = `Event details: ${JSON.stringify({ title: event.title, type: event.type || event.templateId || 'event', location: event.location, guestCount: event.guestCount, agenda: event.agenda || [] })}\nWeather facts and deterministic flags: ${JSON.stringify(weather)}`;

  try {
    const advice = await generateJSON({ system, user });
    if (!validateWeatherAdvice(advice)) return res.status(502).json({ message: 'AI returned an invalid weather advice shape. Please try again.' });
    event.weatherAdvice = { ...advice, generatedAt: new Date(), mode: weather.mode };
    await event.save();
    return res.json(event.weatherAdvice);
  } catch (error) {
    console.error('Weather advice generation failed:', error.message);
    return res.status(502).json({ message: `Unable to generate weather advice: ${error.message}` });
  }
});

router.post('/', async (req, res) => {
  const error = validateEvent(req.body);
  if (error) return res.status(400).json({ message: error });
  const { publicToken: _publicToken, owner: _owner, ...eventInput } = req.body;
  const event = await Event.create({ ...eventInput, owner: req.userId });
  return res.status(201).json(event);
});

router.get('/:id', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
  const event = await Event.findOne({ _id: req.params.id, owner: req.userId });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  await ensurePublicToken(event);
  return res.json(event);
});

router.post('/:id/expenses', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
  const error = validateExpense(req.body);
  if (error) return res.status(400).json({ message: error });
  const event = await Event.findOne({ _id: req.params.id, owner: req.userId });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  event.expenses.push({ category: req.body.category.trim(), description: req.body.description?.trim() || '', amount: Number(req.body.amount), paidTo: req.body.paidTo?.trim() || '', date: req.body.date || undefined });
  await event.save();
  return res.status(201).json(event.expenses.at(-1));
});

router.put('/:id/expenses/:expenseId', async (req, res) => {
  if (!validId(req.params.id) || !validId(req.params.expenseId)) return res.status(400).json({ message: 'Invalid event or expense id' });
  const error = validateExpense(req.body);
  if (error) return res.status(400).json({ message: error });
  const event = await Event.findOne({ _id: req.params.id, owner: req.userId });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  const expense = event.expenses.id(req.params.expenseId);
  if (!expense) return res.status(404).json({ message: 'Expense not found' });
  expense.category = req.body.category.trim();
  expense.description = req.body.description?.trim() || '';
  expense.amount = Number(req.body.amount);
  expense.paidTo = req.body.paidTo?.trim() || '';
  if (req.body.date) expense.date = req.body.date;
  await event.save();
  return res.json(expense);
});

router.delete('/:id/expenses/:expenseId', async (req, res) => {
  if (!validId(req.params.id) || !validId(req.params.expenseId)) return res.status(400).json({ message: 'Invalid event or expense id' });
  const event = await Event.findOne({ _id: req.params.id, owner: req.userId });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  const expense = event.expenses.id(req.params.expenseId);
  if (!expense) return res.status(404).json({ message: 'Expense not found' });
  expense.deleteOne();
  await event.save();
  return res.status(204).send();
});

router.get('/:id/budget-summary', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
  const eventId = new mongoose.Types.ObjectId(req.params.id);
  const event = await Event.findOne({ _id: eventId, owner: req.userId }).select('budget budgetSplit');
  if (!event) return res.status(404).json({ message: 'Event not found' });
  const grouped = await Event.aggregate([
    { $match: { _id: eventId, owner: new mongoose.Types.ObjectId(req.userId) } },
    { $unwind: '$expenses' },
    { $group: { _id: { $toLower: { $trim: { input: '$expenses.category' } } }, category: { $first: '$expenses.category' }, spent: { $sum: '$expenses.amount' }, count: { $sum: 1 } } }
  ]);
  const spentByCategory = new Map(grouped.map((item) => [item._id, { category: item.category, spent: item.spent, count: item.count }]));
  const categories = [];
  const plannedKeys = new Set();
  for (const plannedItem of event.budgetSplit || []) {
    const key = plannedItem.category.trim().toLowerCase();
    plannedKeys.add(key);
    const actual = spentByCategory.get(key);
    const planned = roundMoney(plannedItem.amount);
    const spent = roundMoney(actual?.spent);
    const percentUsed = categoryPercent(spent, planned);
    categories.push({ category: plannedItem.category, planned, spent, remaining: roundMoney(planned - spent), percentUsed, status: planned ? spendingStatus(percentUsed) : 'unplanned' });
  }
  for (const [key, actual] of spentByCategory) {
    if (plannedKeys.has(key)) continue;
    categories.push({ category: actual.category, planned: 0, spent: roundMoney(actual.spent), remaining: roundMoney(-actual.spent), percentUsed: 0, status: 'unplanned' });
  }
  const totalBudget = roundMoney(event.budget);
  const totalPlanned = roundMoney((event.budgetSplit || []).reduce((sum, item) => sum + Number(item.amount || 0), 0));
  const totalSpent = roundMoney(grouped.reduce((sum, item) => sum + Number(item.spent || 0), 0));
  const percentUsed = totalBudget > 0 ? categoryPercent(totalSpent, totalBudget) : (totalSpent > 0 ? 100 : 0);
  return res.json({ totalBudget, totalPlanned, totalSpent, remaining: roundMoney(totalBudget - totalSpent), percentUsed, status: spendingStatus(percentUsed), categories });
});

router.post('/:id/rsvp-token', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
  const event = await Event.findOne({ _id: req.params.id, owner: req.userId });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  event.publicToken = crypto.randomBytes(18).toString('hex');
  await event.save();
  return res.json({ publicToken: event.publicToken });
});

router.put('/:id', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
  const error = validateEvent(req.body);
  if (error) return res.status(400).json({ message: error });
  const { owner: _owner, publicToken: _publicToken, ...updates } = req.body;
  const event = await Event.findOneAndUpdate({ _id: req.params.id, owner: req.userId }, updates, { new: true, runValidators: true });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  return res.json(event);
});

router.delete('/:id', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
  const event = await Event.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  return res.status(204).send();
});

export default router;
