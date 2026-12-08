const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const mongoose = require('mongoose');
const Customer = require('./models/Customer');
const Hub = require('./models/Hub');
const Parcel = require('./models/Parcel');

const SEED_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Mumbai Western Express Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Surat Diamond City Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Rajkot Maintenance Hub',
    city: 'Rajkot',
    pincode: '360001',
    isOperational: false,
  },
];

async function seedDatabase() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/swiftparcel';
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB for seeding');

  await Promise.all([
    Parcel.deleteMany({}),
    Hub.deleteMany({}),
    Customer.deleteMany({}),
  ]);

  const hubs = await Hub.insertMany(SEED_HUBS);
  console.log(`Seeded ${hubs.length} hubs (including 1 non-operational hub)`);

  const customer = await Customer.create({
    name: 'Krisha Shah',
    email: 'krisha@swiftparcel.in',
    password: 'Password@123',
    phone: '9876543210',
    role: 'customer',
  });

  const agent = await Customer.create({
    name: 'Aarav Patel',
    email: 'agent@swiftparcel.in',
    password: 'Agent@123',
    phone: '9876501234',
    role: 'agent',
  });

  const sampleParcels = await Parcel.insertMany([
    {
      trackingId: 'SP1765180001001',
      customerId: customer._id,
      originHubId: hubs[0]._id,
      destinationCity: 'Bengaluru',
      weightKg: 2.5,
      serviceType: 'express',
      charge: Math.round((50 + 20 * 2.5) * 1.5),
      status: 'booked',
    },
    {
      trackingId: 'SP1765180002002',
      customerId: customer._id,
      originHubId: hubs[1]._id,
      destinationCity: 'Pune',
      weightKg: 4,
      serviceType: 'standard',
      charge: Math.round(50 + 20 * 4),
      status: 'in-transit',
    },
    {
      trackingId: 'SP1765180003003',
      customerId: customer._id,
      originHubId: hubs[2]._id,
      destinationCity: 'Delhi',
      weightKg: 1.5,
      serviceType: 'express',
      charge: Math.round((50 + 20 * 1.5) * 1.5),
      status: 'delivered',
    },
  ]);

  console.log(`Seeded customer (${customer.email}), agent (${agent.email}), and ${sampleParcels.length} sample parcels`);
  await mongoose.disconnect();
}

seedDatabase()
  .then(() => {
    console.log('Seed completed successfully');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });

