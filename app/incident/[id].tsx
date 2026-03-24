import { useLocalSearchParams } from 'expo-router';

import IncidentDetailScreen from '../src/screens/IncidentDetailScreen';

export default function IncidentDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  return <IncidentDetailScreen incidentId={id} />;
}
