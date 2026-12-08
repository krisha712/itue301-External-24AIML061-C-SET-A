const express = require('express');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

// POST /api/v1/parcels
router.post('/', authGuard, validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.validatedParcel;

    const parcel = await Parcel.create({
      trackingId: `SP${Date.now()}`,
      customerId: req.user.id,
      originHubId,
      destinationCity,
      weightKg,
      serviceType,
      charge: Number(req.body.charge) || 0,
      status: 'booked',
    });

    return res.status(201).json({
      success: true,
      message: 'Parcel booked successfully.',
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/parcels/my
router.get('/my', authGuard, async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id });

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/parcels
router.get('/', authGuard, authorize('agent', 'admin'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find();

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/parcels/:id/cancel
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this parcel.',
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully.',
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/parcels/:id/status
router.patch('/:id/status', authGuard, authorize('agent', 'admin'), async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Target status is required.',
      });
    }

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    parcel.status = status;
    await parcel.save();

    return res.status(200).json({
      success: true,
      message: `Parcel status updated to "${status}".`,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
