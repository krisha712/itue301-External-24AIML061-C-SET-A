import { useState } from 'react';
import { Link } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';

const INITIAL_PARCELS = [
  {
    _id: 'sample-1',
    trackingId: 'SP1765180001001',
    destinationCity: 'Bengaluru',
    weightKg: 2.5,
    serviceType: 'express',
    status: 'booked',
    charge: 150,
  },
  {
    _id: 'sample-2',
    trackingId: 'SP1765180002002',
    destinationCity: 'Pune',
    weightKg: 4,
    serviceType: 'standard',
    status: 'in-transit',
    charge: 130,
  },
  {
    _id: 'sample-3',
    trackingId: 'SP1765180003003',
    destinationCity: 'Delhi',
    weightKg: 1.5,
    serviceType: 'express',
    status: 'delivered',
    charge: 120,
  },
];

export default function MyParcelsPage() {
  const [parcels, setParcels] = useState(INITIAL_PARCELS);

  const handleCancelParcel = (parcelId) => {
    setParcels((prev) =>
      prev.map((item) =>
        item._id === parcelId ? { ...item, status: 'cancelled' } : item
      )
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>My Parcels</h1>
          <p>View your booked shipments, service tiers, and delivery status badges.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Parcel
        </Link>
      </div>

      <div className="parcels-grid">
        {parcels.map((parcel) => (
          <ParcelCard
            key={parcel._id}
            trackingId={parcel.trackingId}
            destinationCity={parcel.destinationCity}
            weightKg={parcel.weightKg}
            serviceType={parcel.serviceType}
            status={parcel.status}
            charge={parcel.charge}
            onCancel={() => handleCancelParcel(parcel._id)}
          />
        ))}
      </div>
    </div>
  );
}
