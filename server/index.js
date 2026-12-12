import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import eventRoutes from './routes/events.js';
import aiRoutes from './routes/ai.js';
import guestRoutes from './routes/guests.js';
import templateRoutes from './routes/templates.js';

dotenv.config({ override: true });

const requiredEnvironment = ['MONGO_URI', 'JWT_SECRET'];
const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name] || process.env[name].startsWith('replace-with-'));
if (missingEnvironment.length) {
  console.error(`Missing required server configuration: ${missingEnvironment.join(', ')}. Set these values in server/.env.`);
  process.exit(1);
}
if (/[<>]/.test(process.env.MONGO_URI)) {
  console.error('Replace the MongoDB Atlas URI placeholders in server/.env with your cluster and database-user values.');
  process.exit(1);
}

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }));
app.get('/api/health', (_req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  return res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'unavailable',
    database: databaseConnected ? 'connected' : 'disconnected'
  });
});
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api', guestRoutes);

mongoose.connect(process.env.MONGO_URI)
  .then(() => app.listen(port, () => console.log(`API listening on port ${port}`)))
  .catch((error) => {
    console.error('MongoDB Atlas connection failed. Check MONGO_URI, the database user credentials, and the Atlas Network Access allowlist.', error.message);
    process.exit(1);
  });
