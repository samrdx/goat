/**
 * A routine the lifter saved for later use.
 *
 * It is domain data, not a feature detail: the explorer, the workout screen and
 * the future backup importer all speak this shape. `exerciseNames` is an ordered
 * list of catalogue names, exactly as the program catalogue writes them; the
 * matching rules live in `applyRoutineToActiveSession`.
 */
export type RoutineLevel = 'beginner' | 'intermediate' | 'advanced';
export type RoutineGoal = 'hypertrophy' | 'strength' | 'general';
export type RoutineEquipment = 'gym' | 'dumbbell' | 'bodyweight';

export interface SavedRoutine {
  id: string;
  name: string;
  subtitle: string;
  exerciseNames: string[];
  level: RoutineLevel;
  goal: RoutineGoal;
  equipment: RoutineEquipment;
  createdAt: string;
}
