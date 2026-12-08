import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AgentPanel() {
  const { role } = useAuth();

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Agent Operations Panel</h1>
          <p>Restricted workspace for SwiftParcel agents to manage hubs and parcel dispatch.</p>
        </div>
      </div>

      <section className="card">
        <h2 className="card-title">Operations Overview</h2>
        <p className="muted-text">
          Agent route protection active. Live hub management and parcel dispatch APIs are
          connected in Task 2.
        </p>
      </section>
    </div>
  );
}
