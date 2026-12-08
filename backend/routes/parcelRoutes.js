const express = require('express');
const crypto = require('crypto');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();

const ALLOWED_NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

function generateTrackingId() {
  const randomDigits = crypto.randomInt(100, 999);
  return `SP${Date.now()}${randomDigits}`;
}

function calculateParcelCharge(weightKg, serviceType) {
  const multiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round((50 + 20 * weightKg) * multiplier);
}

// POST /api/v1/parcels
router.post('/', authGuard, validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.validatedParcel;

    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: !hub
          ? 'Selected origin hub does not exist.'
          : 'Selected origin hub is currently non-operational.',
      });
    }

    // Server-side charge calculation; ignore any client-supplied charge
    const charge = calculateParcelCharge(weightKg, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity,
      weightKg,
      serviceType,
      charge,
      status: 'booked',
    });

    await parcel.populate('originHubId', 'name city');

    const customer = await Customer.findById(req.user.id).select('email').lean();
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer ? customer.email : 'customer@swiftparcel.in',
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
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/parcels (agent/admin view for managing parcel transitions)
router.get('/', authGuard, authorize('agent', 'admin'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email');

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

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel with status "${parcel.status}". Only booked parcels can be cancelled.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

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

    const expectedNext = ALLOWED_NEXT_STATUS[parcel.status];
    if (!expectedNext || status !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: expectedNext
          ? `Invalid status transition from "${parcel.status}" to "${status}". Next allowed status is "${expectedNext}".`
          : `Parcel in "${parcel.status}" status cannot be transitioned further.`,
      });
    }

    parcel.status = expectedNext;
    await parcel.save();
    await parcel.populate('originHubId', 'name city');
    await parcel.populate('customerId', 'name email');

    return res.status(200).json({
      success: true,
      message: `Parcel status updated to "${expectedNext}".`,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

