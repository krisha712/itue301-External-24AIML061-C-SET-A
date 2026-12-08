const express = require('express');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

const router = express.Router();

function signToken(customer) {
  return jwt.sign(
    { id: customer._id.toString(), role: customer.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
  );
}

function sanitizeCustomer(customer) {
  return {
    id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    role: customer.role,
  };
}

// POST /api/v1/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
      });
    }

    const existing = await Customer.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // Never trust client-provided role; registration always creates customer role
    const customer = await Customer.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: typeof phone === 'string' ? phone.trim() : '',
      role: 'customer',
    });

    const token = signToken(customer);

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      customer: sanitizeCustomer(customer),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password, role } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const customer = await Customer.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await customer.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const requestedRole = typeof role === 'string' ? role.toLowerCase().trim() : '';
    if (requestedRole && ['customer', 'agent'].includes(requestedRole) && customer.role !== requestedRole) {
      return res.status(403).json({
        success: false,
        message:
          requestedRole === 'agent'
            ? 'This account is not an agent account. Please select Customer login.'
            : 'This account is registered as an agent. Please select Agent login.',
      });
    }

    const token = signToken(customer);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      customer: sanitizeCustomer(customer),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

