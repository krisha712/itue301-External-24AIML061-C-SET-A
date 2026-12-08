import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1.5');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadHubs() {
      setHubsLoading(true);
      try {
        const { data } = await apiRequest('/hubs', { token });
        if (!active) return;
        const hubList = data.hubs || [];
        setHubs(hubList);
        const firstOperational = hubList.find((h) => h.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        }
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load dispatch hubs.');
      } finally {
        if (active) setHubsLoading(false);
      }
    }

    loadHubs();
    return () => {
      active = false;
    };
  }, [token]);

  const parsedWeight = Number(weightKg);
  const estimatedCharge = useMemo(() => {
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) return 0;
    const multiplier = serviceType === 'express' ? 1.5 : 1;
    return Math.round((50 + 20 * parsedWeight) * multiplier);
  }, [parsedWeight, serviceType]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);

    if (!originHubId) {
      setError('Please select an origin hub.');
      return;
    }

    if (!Number.isFinite(parsedWeight) || parsedWeight < 0.1 || parsedWeight > 30) {
      setError('Parcel weight must be between 0.1 kg and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await apiRequest('/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: parsedWeight,
          serviceType,
        },
      });

      setBookedParcel(data.parcel);
      setDestinationCity('');
      setWeightKg('1.5');
      setServiceType('standard');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to book parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Book a Parcel</h1>
          <p>Select an operational origin hub, enter shipment details, and confirm your booking.</p>
        </div>
        <Link to="/my-parcels" className="btn btn-outline">
          View My Parcels
        </Link>
      </div>

      {bookedParcel && (
        <div className="alert alert-success booking-success" role="status">
          <div>
            <strong>Parcel Booked Successfully!</strong>
            <p className="success-tracking">
              Tracking ID: <code>{bookedParcel.trackingId}</code> &bull; Charge:{' '}
              <strong>₹{bookedParcel.charge}</strong> &bull; Destination:{' '}
              <strong>{bookedParcel.destinationCity}</strong>
            </p>
          </div>
          <Link to="/my-parcels" className="btn btn-primary btn-sm">
            Track in My Parcels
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
              disabled={hubsLoading}
              required
            >
              <option value="">
                {hubsLoading ? 'Loading hubs...' : 'Select an origin hub'}
              </option>
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id}>
                  {hub.name} — {hub.city} ({hub.pincode})
                  {!hub.isOperational ? ' [Non-Operational]' : ''}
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

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting || hubsLoading}
          >
            {submitting ? 'Confirming Booking...' : `Confirm & Book Parcel (₹${estimatedCharge})`}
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
            Final payable amount is calculated and verified securely by the SwiftParcel server
            using formula <code>round((50 + 20 × weightKg) × multiplier)</code>.
          </p>
        </aside>
      </div>
    </div>
  );
}

