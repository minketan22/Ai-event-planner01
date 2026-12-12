import mongoose from 'mongoose';
import crypto from 'crypto';

const expenseSchema = new mongoose.Schema({
  category: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  amount: { type: Number, required: true, min: 0 },
  paidTo: { type: String, trim: true, default: '' },
  date: { type: Date, default: Date.now }
}, { _id: true });

const weatherForecastDaySchema = new mongoose.Schema({
  date: { type: Date, required: true },
  condition: { type: String, trim: true, default: '' },
  minTemperature: Number,
  maxTemperature: Number,
  precipitationProbability: { type: Number, min: 0, max: 100 },
  windSpeed: { type: Number, min: 0 }
}, { _id: false });

const weatherSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: false },
  units: { type: String, enum: ['metric', 'imperial'], default: 'metric' },
  coordinates: {
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    timezone: { type: String, trim: true, default: '' }
  },
  alertThresholds: {
    precipitationProbability: { type: Number, min: 0, max: 100, default: 60 },
    windSpeed: { type: Number, min: 0 },
    minimumTemperature: Number,
    maximumTemperature: Number
  },
  latestForecast: {
    provider: { type: String, trim: true, default: '' },
    fetchedAt: Date,
    current: {
      condition: { type: String, trim: true, default: '' },
      temperature: Number,
      feelsLike: Number,
      precipitationProbability: { type: Number, min: 0, max: 100 },
      windSpeed: { type: Number, min: 0 },
      humidity: { type: Number, min: 0, max: 100 }
    },
    days: [weatherForecastDaySchema]
  },
  contingencyPlan: { type: String, trim: true, default: '' }
}, { _id: false });

const weatherAdviceSchema = new mongoose.Schema({
  riskLevel: { type: String, enum: ['low', 'medium', 'high'], required: true },
  summary: { type: String, required: true, trim: true },
  risks: [{ type: String, trim: true }],
  backupPlan: { type: String, required: true, trim: true },
  timingSuggestions: [{ original: { type: String, trim: true }, suggested: { type: String, trim: true }, reason: { type: String, trim: true } }],
  checklistAdditions: [{ type: String, trim: true }],
  generatedAt: { type: Date, required: true },
  mode: { type: String, enum: ['forecast', 'seasonal-estimate'], required: true }
}, { _id: false });

const eventSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  publicToken: { type: String, unique: true, index: true, default: () => crypto.randomBytes(18).toString('hex') },
  templateId: { type: String, trim: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  date: { type: Date },
  location: { type: String, required: true, trim: true },
  budget: { type: Number, required: true, min: 0 },
  guestCount: { type: Number, required: true, min: 1 },
  agenda: [{ time: String, activity: String }],
  checklist: [{ task: String, done: { type: Boolean, default: false } }],
  budgetSplit: [{ category: String, amount: { type: Number, min: 0 } }],
  expenses: [expenseSchema],
  weather: { type: weatherSchema, default: () => ({}) },
  weatherAdvice: { type: weatherAdviceSchema, default: undefined }
}, { timestamps: true });

export default mongoose.model('Event', eventSchema);
