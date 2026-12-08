import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';

const INITIAL_HUBS = [
  { _id: 'hub-ahd', name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001' },
  { _id: 'hub-bom', name: 'Mumbai Western Express Hub', city: 'Mumbai', pincode: '400001' },
  { _id: 'hub-srt', name: 'Surat Diamond City Hub', city: 'Surat', pincode: '395003' },
];

export default function BookParcelPage() {
  const [originHubId, setOriginHubId] = useState(INITIAL_HUBS[0]._id);
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1.5');
  const [serviceType, setServiceType] = useState('standard');
  const [error, setError] = useState('');
  const [bookedSummary, setBookedSummary] = useState(null);

  const parsedWeight = Number(weightKg);
  const estimatedCharge = useMemo(() => {
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) return 0;
    const multiplier = serviceType === 'express' ? 1.5 : 1;
    return Math.round((50 + 20 * parsedWeight) * multiplier);
  }, [parsedWeight, serviceType]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setBookedSummary(null);

    if (!originHubId) {
      setError('Please select an origin hub.');
      return;
    }

    if (!Number.isFinite(parsedWeight) || parsedWeight < 0.1 || parsedWeight > 30) {
      setError('Parcel weight must be between 0.1 kg and 30 kg.');
      return;
    }

    setBookedSummary({
      destinationCity: destinationCity.trim(),
      weightKg: parsedWeight,
      serviceType,
      charge: estimatedCharge,
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Book a Parcel</h1>
          <p>Select an origin hub, enter shipment details, and preview your calculated fare.</p>
        </div>
        <Link to="/my-parcels" className="btn btn-outline">
          View My Parcels
        </Link>
      </div>

      {bookedSummary && (
        <div className="alert alert-success booking-success" role="status">
          <div>
            <strong>Booking Form Validated</strong>
            <p className="success-tracking">
              Destination: <strong>{bookedSummary.destinationCity}</strong> &bull; Weight:{' '}
              <strong>{bookedSummary.weightKg} kg</strong> &bull; Calculated Charge:{' '}
              <strong>₹{bookedSummary.charge}</strong>
            </p>
          </div>
          <Link to="/my-parcels" className="btn btn-primary btn-sm">
            Go to My Parcels
          </Link>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="booking-grid">
        <form onSubmit={handleSubmit} className="card form-card">
          <h2 className="card-title">Shipment Details</h2>

          <div className="form-group">
            <label htmlFor="originHubId">Origin Hub</label>
            <select
              id="originHubId"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              required
            >
              {INITIAL_HUBS.map((hub) => (
                <option key={hub._id} value={hub._id}>
                  {hub.name} — {hub.city} ({hub.pincode})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              required
              minLength={2}
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g., Bengaluru, New Delhi, Pune"
            />
          </div>

          <div className="form-group">
            <label htmlFor="weightKg">Parcel Weight (kg)</label>
            <input
              id="weightKg"
              type="number"
              step="0.1"
              min="0.1"
              max="30"
              required
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
            />
            <span className="field-hint">Allowed range: 0.1 kg to 30 kg</span>
          </div>

          <div className="form-group">
            <label htmlFor="serviceType">Service Type</label>
            <div className="service-options">
              <label
                className={`service-option ${serviceType === 'standard' ? 'selected' : ''}`}
              >
                <input
                  type="radio"
                  name="serviceType"
                  value="standard"
                  checked={serviceType === 'standard'}
                  onChange={(e) => setServiceType(e.target.value)}
                />
                <div>
                  <strong>Standard Delivery</strong>
                  <span>1.0× base rate &bull; Reliable ground transit</span>
                </div>
              </label>

              <label
                className={`service-option ${serviceType === 'express' ? 'selected' : ''}`}
              >
                <input
                  type="radio"
                  name="serviceType"
                  value="express"
                  checked={serviceType === 'express'}
                  onChange={(e) => setServiceType(e.target.value)}
                />
                <div>
                  <strong>Express Priority</strong>
                  <span>1.5× priority rate &bull; Expedited air &amp; hub routing</span>
                </div>
              </label>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full">
            Confirm &amp; Book Parcel (₹{estimatedCharge})
          </button>
        </form>

        <aside className="card summary-card">
          <h2 className="card-title">Fare Summary</h2>
          <div className="summary-rows">
            <div className="summary-row">
              <span>Base Handling Fee</span>
              <span>₹50</span>
            </div>
            <div className="summary-row">
              <span>Weight Charge ({Number.isFinite(parsedWeight) ? parsedWeight : 0} kg × ₹20)</span>
              <span>
                ₹{Number.isFinite(parsedWeight) && parsedWeight > 0 ? (20 * parsedWeight).toFixed(0) : 0}
              </span>
            </div>
            <div className="summary-row">
              <span>Service Multiplier</span>
              <span>{serviceType === 'express' ? '1.5× (EXPRESS)' : '1.0× (Standard)'}</span>
            </div>
            <div className="summary-divider" />
            <div className="summary-row summary-total">
              <span>Estimated Total</span>
              <span>₹{estimatedCharge}</span>
            </div>
          </div>
          <p className="summary-note">
            Calculated dynamically using <code>round((50 + 20 × weightKg) × multiplier)</code>.
          </p>
        </aside>
      </div>
    </div>
  );
}
