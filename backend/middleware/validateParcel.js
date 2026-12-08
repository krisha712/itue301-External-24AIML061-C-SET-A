const mongoose = require('mongoose');

function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};
  const errors = [];

  if (!originHubId || !mongoose.Types.ObjectId.isValid(originHubId)) {
    errors.push('A valid originHubId is required.');
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length < 2) {
    errors.push('destinationCity is required and must be at least 2 characters.');
  }

  const parsedWeight = Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    !Number.isFinite(parsedWeight) ||
    parsedWeight < 0.1 ||
    parsedWeight > 30
  ) {
    errors.push('weightKg must be a number between 0.1 and 30.');
  }

  if (serviceType !== undefined && !['standard', 'express'].includes(serviceType)) {
    errors.push('serviceType must be either "standard" or "express".');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors,
    });
  }

  req.validatedParcel = {
    originHubId,
    destinationCity: destinationCity.trim(),
    weightKg: parsedWeight,
    serviceType: serviceType || 'standard',
  };

  return next();
}

module.exports = validateParcel;

