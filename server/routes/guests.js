import express from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Guest from '../models/Guest.js';
import auth from '../middleware/auth.js';

const router = express.Router();
const rsvpLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });

function validId(id) {
  return mongoose.isValidObjectId(id);
}

function validateGuest(body) {
  if (!body.name?.trim()) return 'Name is required';
  if (!body.email?.trim() && !body.phone?.trim()) return 'Email or phone is required';
  if (!['yes', 'no', 'maybe'].includes(body.status)) return 'Status must be yes, no, or maybe';
  if (!Number.isInteger(Number(body.plusOnes)) || Number(body.plusOnes) < 0 || Number(body.plusOnes) > 20) return 'Plus ones must be a whole number from 0 to 20';
  return null;
}

router.get('/events/:id/guests', auth, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid event id' });
  const event = await Event.findOne({ _id: req.params.id, owner: req.userId });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  const guests = await Guest.find({ event: event._id }).sort({ createdAt: -1 });
  return res.json(guests);
});

router.post('/rsvp/:token', rsvpLimiter, async (req, res) => {
  const error = validateGuest(req.body);
  if (error) return res.status(400).json({ message: error });
  let token;
  try {
    token = decodeURIComponent(req.params.token).trim().replace(/[.,;)]+$/, '');
  } catch {
    return res.status(404).json({ message: 'RSVP link not found' });
  }
  const tokenCandidates = [token];
  if (token.length === 37 && /^[a-f0-9]+$/i.test(token)) {
    tokenCandidates.push(token.slice(0, 36), token.slice(1));
  }
  const escapedToken = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const event = await Event.findOne({
    $or: [
      { publicToken: { $in: tokenCandidates } },
      { publicToken: { $regex: `^${escapedToken}$`, $options: 'i' } }
    ]
  });
  if (!event) return res.status(404).json({ message: 'RSVP link not found' });

  const email = req.body.email?.trim().toLowerCase() || undefined;
  const phone = req.body.phone?.trim() || undefined;
  const identity = email ? { event: event._id, email } : { event: event._id, phone };
  const guest = await Guest.findOneAndUpdate(identity, {
    event: event._id,
    name: req.body.name.trim(),
    email,
    phone,
    status: req.body.status,
    dietaryPreference: req.body.dietaryPreference?.trim() || '',
    plusOnes: Number(req.body.plusOnes),
    respondedAt: new Date()
  }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true });
  return res.status(200).json({ message: 'RSVP saved', guest });
});

export default router;
