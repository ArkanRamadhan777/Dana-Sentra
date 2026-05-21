const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const { errorHandler, AppError } = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./routes/auth.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const memberRoutes = require('./routes/member.routes');
const savingRoutes = require('./routes/saving.routes');
const loanRoutes = require('./routes/loan.routes');
const installmentRoutes = require('./routes/installment.routes');
const reportRoutes = require('./routes/report.routes');
const shuRoutes = require('./routes/shu.routes');
const settingsRoutes = require('./routes/settings.routes');

const app = express();

// Global Middlewares
app.use(cors({
  origin: '*', // In production, replace with specific frontend domain
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/savings', savingRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/installments', installmentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/shu', shuRoutes);
app.use('/api/settings', settingsRoutes);

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Dana Sentra Koperasi API is running smoothly',
    timestamp: new Date().toISOString()
  });
});

// Handle Undefined Routes
app.all('*', (req, res, next) => {
  next(new AppError(`Tidak dapat menemukan rute ${req.originalUrl} pada server ini`, 404));
});

// Centralized Error Middleware
app.use(errorHandler);

module.exports = app;
