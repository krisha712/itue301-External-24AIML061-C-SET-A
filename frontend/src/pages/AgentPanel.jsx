import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

export default function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [cacheHeader, setCacheHeader] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    if (role !== 'agent') return;
    let active = true;

    async function loadAgentData() {
      setLoading(true);
      setError('');

      try {
        const [hubsRes, parcelsRes] = await Promise.all([
          apiRequest('/hubs', { token }),
          apiRequest('/parcels', { token }),
        ]);
        if (!active) return;
        setHubs(hubsRes.data.hubs || []);
        setCacheHeader(hubsRes.cacheStatus || 'N/A');
        setParcels(parcelsRes.data.parcels || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(err.message || 'Unable to load agent operations data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAgentData();
    return () => {
      active = false;
    };
  }, [token, role, logout, navigate]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  const handleToggleHub = async (hub) => {
    setError('');
    setFeedback('');
    setBusyId(hub._id);

    try {
      const { data } = await apiRequest(`/hubs/${hub._id}`, {
        method: 'PATCH',
        token,
        body: { isOperational: !hub.isOperational },
      });

      setHubs((prev) => prev.map((h) => (h._id === hub._id ? data.hub : h)));
      setFeedback(
        `${data.hub.name} marked as ${
          data.hub.isOperational ? 'Operational' : 'Non-Operational'
        } (hubs:all cache invalidated).`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to update hub.');
    } finally {
      setBusyId('');
    }
  };

  const handleAdvanceStatus = async (parcel) => {
    const nextStatus = NEXT_STATUS[parcel.status];
    if (!nextStatus) return;

    setError('');
    setFeedback('');
    setBusyId(parcel._id);

    try {
      const { data } = await apiRequest(`/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });

      setParcels((prev) => prev.map((p) => (p._id === parcel._id ? data.parcel : p)));
      setFeedback(`Parcel ${data.parcel.trackingId} transitioned to "${data.parcel.status}".`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to update parcel status.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Agent Operations Panel</h1>
          <p>
            Manage dispatch hub operational availability and advance active parcel delivery stages.
          </p>
        </div>
        {cacheHeader && (
          <span className={`cache-pill cache-${cacheHeader.toLowerCase()}`}>
            Hubs X-Cache: {cacheHeader}
          </span>
        )}
      </div>

      {feedback && (
        <div className="alert alert-success" role="status">
          {feedback}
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
          <p>Loading operations console...</p>
        </div>
      ) : (
        <div className="agent-sections">
          <section className="card">
            <h2 className="card-title">Hub Network Status ({hubs.length})</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Hub Name</th>
                    <th>City</th>
                    <th>Pincode</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {hubs.map((hub) => (
                    <tr key={hub._id}>
                      <td><strong>{hub.name}</strong></td>
                      <td>{hub.city}</td>
                      <td><code>{hub.pincode}</code></td>
                      <td>
                        <span
                          className={`status-badge ${
                            hub.isOperational ? 'status-delivered' : 'status-cancelled'
                          }`}
                        >
                          {hub.isOperational ? 'Operational' : 'Maintenance'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            hub.isOperational ? 'btn-danger-outline' : 'btn-primary'
                          }`}
                          disabled={busyId === hub._id}
                          onClick={() => handleToggleHub(hub)}
                        >
                          {busyId === hub._id
                            ? 'Updating...'
                            : hub.isOperational
                            ? 'Set Non-Operational'
                            : 'Activate Hub'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2 className="card-title">Parcel Dispatch Queue ({parcels.length})</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Customer</th>
                    <th>Destination</th>
                    <th>Service</th>
                    <th>Current Status</th>
                    <th>Transition</th>
                  </tr>
                </thead>
                <tbody>
                  {parcels.map((parcel) => {
                    const nextStatus = NEXT_STATUS[parcel.status];
                    return (
                      <tr key={parcel._id}>
                        <td><code>{parcel.trackingId}</code></td>
                        <td>{parcel.customerId?.name || 'Customer'}</td>
                        <td>{parcel.destinationCity}</td>
                        <td>
                          {parcel.serviceType === 'express' ? (
                            <span className="tag-express">EXPRESS</span>
                          ) : (
                            'Standard'
                          )}
                        </td>
                        <td>
                          <span className={`status-badge status-${parcel.status}`}>
                            {parcel.status}
                          </span>
                        </td>
                        <td>
                          {nextStatus ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={busyId === parcel._id}
                              onClick={() => handleAdvanceStatus(parcel)}
                            >
                              {busyId === parcel._id
                                ? 'Updating...'
                                : `Move to ${nextStatus}`}
                            </button>
                          ) : (
                            <span className="muted-text">Terminal state</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

