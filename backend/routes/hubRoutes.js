const express = require('express');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const cache = require('../utils/cache');

const router = express.Router();
const HUBS_CACHE_KEY = 'hubs:all';

// GET /api/v1/hubs
router.get('/', async (req, res, next) => {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        hubs: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ city: 1, name: 1 }).lean();
    cache.set(HUBS_CACHE_KEY, hubs);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      hubs,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/hubs/:id
router.patch('/:id', authGuard, authorize('agent', 'admin'), async (req, res, next) => {
  try {
    const allowedUpdates = {};
    const { isOperational, name, city, pincode } = req.body || {};

    if (typeof isOperational === 'boolean') allowedUpdates.isOperational = isOperational;
    if (typeof name === 'string' && name.trim()) allowedUpdates.name = name.trim();
    if (typeof city === 'string' && city.trim()) allowedUpdates.city = city.trim();
    if (typeof pincode === 'string' && pincode.trim()) allowedUpdates.pincode = pincode.trim();

    if (Object.keys(allowedUpdates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid hub update fields provided.',
      });
    }

    const updatedHub = await Hub.findByIdAndUpdate(req.params.id, allowedUpdates, {
      new: true,
      runValidators: true,
    });

    if (!updatedHub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.',
      });
    }

    cache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Hub updated successfully.',
      hub: updatedHub,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

