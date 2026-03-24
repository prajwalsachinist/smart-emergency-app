import IncidentListScreen from '../src/screens/IncidentListScreen';
import { useAuth } from '../src/state/AuthContext';

export default function ResponderIncidentsRoute() {
  const { currentUser } = useAuth();
  const unitId = currentUser?.unitId;

  return (
    <IncidentListScreen
      title="My Incidents"
      subtitle={unitId ? `Active assignments for ${unitId}` : 'Active assignments for your selected unit'}
      scope="mine"
    />
  );
}

