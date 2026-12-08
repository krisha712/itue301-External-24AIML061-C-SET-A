import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import ParcelCard from '../components/ParcelCard';

const FILTER_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: 'booked', label: 'Booked' },
  { key: 'in-transit', label: 'In Transit' },
  { key: 'out-for-delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    let active = true;

    async function fetchMyParcels() {
      setLoading(true);
      setError('');

      try {
        const { data } = await apiRequest('/parcels/my', { token });
        if (!active) return;
        setParcels(data.parcels || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your parcels. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchMyParcels();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancelParcel = async (parcelId) => {
    setActionMessage('');
    setError('');

    try {
      const { data } = await apiRequest(`/parcels/${parcelId}/cancel`, {
        method: 'PATCH',
        token,
      });

      // Update local state from API response without refetching the entire list
      setParcels((prev) =>
        prev.map((item) => (item._id === parcelId ? data.parcel : item))
      );
      setActionMessage(`Parcel ${data.parcel.trackingId} has been cancelled.`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Unable to cancel parcel.');
    }
  };

  const statusCounts = useMemo(() => {
    const counts = { all: parcels.length };
    for (const p of parcels) {
      counts[p.status] = (counts[p.status] || 0) + 1;
    }
    return counts;
  }, [parcels]);

  const filteredParcels = useMemo(() => {
    if (statusFilter === 'all') return parcels;
    return parcels.filter((p) => p.status === statusFilter);
  }, [parcels, statusFilter]);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>My Parcels</h1>
          <p>Track all your booked shipments, filter by delivery stage, or cancel booked parcels.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Parcel
        </Link>
      </div>

      <div className="filter-bar" role="tablist" aria-label="Filter parcels by status">
        {FILTER_OPTIONS.map((option) => (
          <button
            key={option.key}
            type="button"
            role="tab"
            aria-selected={statusFilter === option.key}
            className={`filter-pill ${statusFilter === option.key ? 'active' : ''}`}
            onClick={() => setStatusFilter(option.key)}
          >
            <span>{option.label}</span>
            <span className="filter-count">{statusCounts[option.key] || 0}</span>
          </button>
        ))}
      </div>

      {actionMessage && (
        <div className="alert alert-success" role="status">
          {actionMessage}
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="state-box" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading your parcels...</p>
        </div>
      ) : filteredParcels.length === 0 ? (
        <div className="state-box">
          <h3>No parcels found</h3>
          <p>
            {statusFilter === 'all'
              ? 'You have not booked any parcels yet.'
              : `No parcels currently have the "${statusFilter}" status.`}
          </p>
          {statusFilter === 'all' && (
            <Link to="/book" className="btn btn-primary btn-sm">
              Book Your First Parcel
            </Link>
          )}
        </div>
      ) : (
        <div className="parcels-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              originHubName={
                parcel.originHubId
                  ? `${parcel.originHubId.name} (${parcel.originHubId.city})`
                  : undefined
              }
              createdAt={parcel.createdAt}
              onCancel={() => handleCancelParcel(parcel._id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

