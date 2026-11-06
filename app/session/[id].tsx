import { useLocalSearchParams } from 'expo-router';

import { SessionDetailScreen } from '@/features/session-detail/session-detail-screen';

export default function SessionRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SessionDetailScreen sessionId={id} />;
}
