const express = require('express');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { createClient } = require('redis');

const router = express.Router();
const prisma = new PrismaClient();

// Redis client for caching (optional)
let redis;
const initRedis = async () => {
  try {
    if (process.env.REDIS_URL) {
      redis = createClient({ url: process.env.REDIS_URL });
      await redis.connect();
      console.log('Data route Redis connected successfully');
    } else {
      console.log('No REDIS_URL provided for data route, caching disabled');
    }
  } catch (error) {
    console.warn('Data route Redis connection failed, caching disabled:', error.message);
    redis = null;
  }
};

// Initialize Redis asynchronously
initRedis();

// Middleware to verify JWT
const authenticate = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Access denied' });
  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    req.user = verified;
    next();
  } catch (error) {
    res.status(400).json({ error: 'Invalid token' });
  }
};

// Get all states
router.get('/states', authenticate, async (req, res) => {
  try {
    const cacheKey = 'states';
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(JSON.parse(cached));
      }
    }
    const states = await prisma.state.findMany();
    if (redis) {
      await redis.set(cacheKey, JSON.stringify(states), 'EX', 3600);
    }
    res.json(states);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch states' });
  }
});

// Get districts by state
router.get('/districts/:stateId', authenticate, async (req, res) => {
  try {
    const stateId = parseInt(req.params.stateId);
    const cacheKey = `districts:${stateId}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(JSON.parse(cached));
      }
    }
    const districts = await prisma.district.findMany({
      where: {
        stateId,
        subDistricts: {
          some: {},
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
    if (redis) {
      await redis.set(cacheKey, JSON.stringify(districts), 'EX', 3600);
    }
    res.json(districts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch districts' });
  }
});

// Get subdistricts by district
router.get('/subdistricts/:districtId', authenticate, async (req, res) => {
  try {
    const districtId = parseInt(req.params.districtId);
    const cacheKey = `subdistricts:${districtId}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(JSON.parse(cached));
      }
    }
    const subDistricts = await prisma.subDistrict.findMany({
      where: { districtId },
      orderBy: {
        name: 'asc',
      },
    });
    if (redis) {
      await redis.set(cacheKey, JSON.stringify(subDistricts), 'EX', 3600);
    }
    res.json(subDistricts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch subdistricts' });
  }
});

// Get villages by subdistrict
router.get('/villages/subdistrict/:subDistrictId', authenticate, async (req, res) => {
  try {
    const subDistrictId = parseInt(req.params.subDistrictId);
    const cacheKey = `villages:${subDistrictId}`;
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(JSON.parse(cached));
      }
    }
    const villages = await prisma.village.findMany({
      where: { subDistrictId },
      orderBy: {
        name: 'asc',
      },
    });
    if (redis) {
      await redis.set(cacheKey, JSON.stringify(villages), 'EX', 3600);
    }
    res.json(villages);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch villages' });
  }
});

// Search villages
router.get('/search', authenticate, async (req, res) => {
  try {
    const { q } = req.query;
    const villages = await prisma.village.findMany({
      where: {
        name: {
          contains: q,
          mode: 'insensitive',
        },
      },
      include: {
        subDistrict: {
          include: {
            district: {
              include: {
                state: {
                  include: {
                    country: true
                  }
                }
              }
            }
          }
        },
      },
    });
    res.json(villages);
  } catch (error) {
    res.status(500).json({ error: 'Search failed' });
  }
});

module.exports = router;