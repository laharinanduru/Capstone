const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis').default;
const { createClient } = require('redis');
require('dotenv').config();

const app = express();
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
}));
app.use(express.json());

// Redis client for caching (optional)
let redisClient;
const initRedis = async () => {
  try {
    if (process.env.REDIS_URL) {
      redisClient = createClient({ url: process.env.REDIS_URL });
      await redisClient.connect();
      console.log('Redis connected successfully');
    } else {
      console.log('No REDIS_URL provided, caching disabled');
    }
  } catch (error) {
    console.warn('Redis connection failed, caching disabled:', error.message);
    redisClient = null;
  }
};

// Rate limiting (will use Redis if available, otherwise memory)
let limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
});

// Update limiter when Redis connects
const updateLimiter = () => {
  if (redisClient) {
    limiter = rateLimit({
      store: new RedisStore({
        sendCommand: (...args) => redisClient.sendCommand(args),
      }),
      windowMs: 15 * 60 * 1000,
      max: 100,
      message: 'Too many requests from this IP, please try again later.',
    });
    console.log('Rate limiter updated to use Redis');
  }
};

app.use((req, res, next) => {
  limiter(req, res, next);
});


// Initialize Redis asynchronously
initRedis().then(updateLimiter);

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'Village Geodata API - SaaS Platform' });
});

// Placeholder for auth routes
app.use('/auth', require('./routes/auth'));

// Placeholder for data routes
app.use('/api', require('./routes/data'));

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});