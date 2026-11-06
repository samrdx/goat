import { useLocalSearchParams } from 'expo-router';

import { WorkoutScreen } from '@/features/workout/workout-screen';

export default function WorkoutRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WorkoutScreen sessionId={id} />;
}
