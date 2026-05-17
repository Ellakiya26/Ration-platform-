import 'dotenv/config';
import express from 'express';
import cors    from 'cors';
import morgan  from 'morgan';
import connectDB from './config/db.js';

import authRoutes      from './routes/authRoutes.js';
import bookingRoutes   from './routes/bookingRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import userRoutes      from './routes/userRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';

connectDB();

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

app.use('/api/auth',       authRoutes);
app.use('/api/bookings',   bookingRoutes);
app.use('/api/inventory',  inventoryRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/complaints', complaintRoutes);

app.get('/api/health', (req, res) =>
  res.json({ status: 'ok', timestamp: new Date() })
);

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message    = err.isOperational ? err.message : 'Something went wrong.';
  if (process.env.NODE_ENV === 'development') console.error(err);
  res.status(statusCode).json({ status: 'error', message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));