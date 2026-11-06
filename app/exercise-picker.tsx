import { useLocalSearchParams } from 'expo-router';

import { ExercisePickerScreen } from '@/features/exercises/exercise-picker-screen';

export default function ExercisePickerRoute() {
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();
  return <ExercisePickerScreen sessionId={sessionId} />;
}
