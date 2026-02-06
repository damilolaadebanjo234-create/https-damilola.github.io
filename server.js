require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const bookingRoutes = require('./routes/booking');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Connect to MongoDB (only if MONGODB_URI is set)
if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.error('MongoDB connection error:', err));
} else {
  console.warn('MONGODB_URI not set — skipping MongoDB connection. Set MONGODB_URI in .env to enable DB.');
}

// Routes
app.use('/api/booking', bookingRoutes);

// Health and test endpoints (useful when debugging connectivity)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: Date.now() });
});

app.post('/test-echo', (req, res) => {
  // Echo back JSON to verify POSTs without DB or file interactions
  res.json({ received: req.body });
});

// Serve frontend static files from /public
app.use(express.static(path.join(__dirname, 'public')));

// Fallback to index.html for client-side routes (exclude API paths)
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handlers for safer debugging
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception thrown:', err);
  // exit to allow service manager to restart (if any)
  process.exit(1);
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));