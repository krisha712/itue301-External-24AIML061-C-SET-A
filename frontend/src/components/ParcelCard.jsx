import { useState } from 'react';

const STATUS_LABELS = {
  booked: 'Booked',
  'in-transit': 'In Transit',
  'out-for-delivery': 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  originHubName,
  createdAt,
  onCancel,
}) {
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const handleConfirmCancel = async () => {
    setCancelling(true);
    try {
      await onCancel();
    } finally {
      setCancelling(false);
      setConfirming(false);
    }
  };

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="tracking-label">Tracking ID</span>
          <h3 className="tracking-id">{trackingId}</h3>
        </div>
        <div className="badge-stack">
          {serviceType === 'express' && <span className="tag-express">EXPRESS</span>}
          <span className={`status-badge status-${status}`}>
            {STATUS_LABELS[status] || status}
          </span>
        </div>
      </div>

      <div className="parcel-details-grid">
        <div className="detail-item">
          <span className="detail-label">Destination</span>
          <span className="detail-value">{destinationCity}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Weight</span>
          <span className="detail-value">{weightKg} kg</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Service</span>
          <span className="detail-value capitalize">{serviceType}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Charge</span>
          <span className="detail-value price">₹{charge}</span>
        </div>
        {originHubName && (
          <div className="detail-item detail-wide">
            <span className="detail-label">Origin Hub</span>
            <span className="detail-value">{originHubName}</span>
          </div>
        )}
        {createdAt && (
          <div className="detail-item detail-wide">
            <span className="detail-label">Booked On</span>
            <span className="detail-value">
              {new Date(createdAt).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </span>
          </div>
        )}
      </div>

      {status === 'booked' && onCancel && (
        <div className="parcel-card-footer">
          {!confirming ? (
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={() => setConfirming(true)}
            >
              Cancel Parcel
            </button>
          ) : (
            <div className="confirm-bar">
              <span className="confirm-text">Confirm cancellation?</span>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={cancelling}
                  onClick={handleConfirmCancel}
                >
                  {cancelling ? 'Cancelling...' : 'Yes, Cancel'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={cancelling}
                  onClick={() => setConfirming(false)}
                >
                  Keep
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

