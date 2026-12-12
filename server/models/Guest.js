import mongoose from 'mongoose';

const guestSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, trim: true },
  status: { type: String, enum: ['yes', 'no', 'maybe'], required: true },
  dietaryPreference: { type: String, trim: true, default: '' },
  plusOnes: { type: Number, min: 0, default: 0 },
  respondedAt: { type: Date, default: Date.now }
}, { timestamps: true });

guestSchema.index({ event: 1, email: 1 }, { unique: true, sparse: true });
guestSchema.index({ event: 1, phone: 1 }, { unique: true, sparse: true });

export default mongoose.model('Guest', guestSchema);
