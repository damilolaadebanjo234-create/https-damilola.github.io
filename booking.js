const express = require('express');
const router = express.Router();
const Booking = require('../models/booking');
const { body, validationResult } = require('express-validator');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

// Configure mail transporter (requires SMTP env vars)
const mailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// Create a new booking with input validation
router.post('/', [
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters.'),
  body('email').isEmail().withMessage('Invalid email address.'),
  body('phone').trim().matches(/^[+\d][\d\s-]{6,}$/).withMessage('Invalid phone number.'),
  body('service').notEmpty().withMessage('Service is required.'),
  body('date').custom(value => {
    const d = new Date(value);
    if (isNaN(d.getTime())) throw new Error('Invalid date.');
    if (d <= new Date()) throw new Error('Date must be in the future.');
    return true;
  })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const booking = new Booking(req.body);

    // Use MongoDB when connected; otherwise store bookings locally for development
    if (require('mongoose').connection.readyState === 1) {
      await booking.save();
    } else {
      const dataDir = path.join(__dirname, '..', 'data');
      const dataFile = path.join(dataDir, 'bookings.json');
      if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
      const arr = fs.existsSync(dataFile) && fs.readFileSync(dataFile, 'utf8').trim() ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : [];
      arr.push({
        name: booking.name,
        email: booking.email,
        phone: booking.phone,
        service: booking.service,
        date: booking.date,
        createdAt: booking.createdAt || new Date()
      });
      fs.writeFileSync(dataFile, JSON.stringify(arr, null, 2));
      console.warn('MongoDB not connected — booking stored locally at', dataFile);
    }

    // Send notification e-mail to salon (best-effort)
    (async () => {
      try {
        const salonEmail = process.env.SALON_EMAIL;
        if (salonEmail) {
          const info = await mailTransporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: salonEmail,
            subject: `New booking: ${booking.name}`,
            text: `New booking from ${booking.name}\nEmail: ${booking.email}\nPhone: ${booking.phone || 'N/A'}\nService: ${booking.service}\nDate: ${booking.date}`
          });
          console.log('Booking notification sent:', info.messageId);
        }
        // Optional: send confirmation to client if SMTP supports it
        if (process.env.SEND_CLIENT_CONFIRMATION === 'true') {
          await mailTransporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: booking.email,
            subject: 'Your booking at Glamour Hair Studio',
            text: `Hi ${booking.name},\n\nThanks for booking ${booking.service} on ${booking.date}. We will contact you with details.`
          });
        }
      } catch (mailErr) {
        console.error('Error sending booking email:', mailErr);
      }
    })();

    // Respond to client
    res.status(201).json({ message: 'Booking saved' });
  } catch (err) {
    console.error('Booking save error:', err);
    res.status(400).json({ error: 'Invalid booking data', details: err.message });
  }
});

// Get all bookings
router.get('/', async (req, res) => {
  try {
    if (require('mongoose').connection.readyState === 1) {
      const bookings = await Booking.find();
      return res.json(bookings);
    }

    // Fallback: read local file
    const dataFile = path.join(__dirname, '..', 'data', 'bookings.json');
    if (fs.existsSync(dataFile)) {
      const arr = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
      return res.json(arr);
    }

    res.json([]);
  } catch (err) {
    console.error('Fetch bookings error:', err);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

module.exports = router;
