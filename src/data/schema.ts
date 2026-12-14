import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

/**
 * Goat's SQLite schema.
 *
 * Weights are stored in kilograms only. The UI formats; it never converts state.
 * Every timestamp is an ISO-8601 string so it sorts lexicographically and
 * survives a round trip through JSON export.
 */

export const exercises = sqliteTable(
  'exercises',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    primaryMuscle: text('primary_muscle').notNull(),
    equipment: text('equipment').notNull(),
    /** `strength` (weight × reps) or `timed` (duration); added later, old rows are strength. */
    kind: text('kind').notNull().default('strength'),
    isCustom: integer('is_custom', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (table) => [uniqueIndex('exercises_name_unique').on(table.name)],
);

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  /** The lifter's own label, or null for the date-based fallback. */
  name: text('name'),
  startedAt: text('started_at').notNull(),
  finishedAt: text('finished_at'),
  notes: text('notes'),
  /** The routine last applied to the session, or null. Not a foreign key: a routine can be deleted later. */
  routineId: text('routine_id'),
  /**
   * JSON object of `RoutineExerciseTarget` by exercise name, replacing the
   * routine's targets for this session only. Nullable and added later: null
   * reads as no overrides.
   */
  targetOverrides: text('target_overrides'),
});

export const sessionExercises = sqliteTable(
  'session_exercises',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    exerciseId: text('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'restrict' }),
    position: integer('position').notNull(),
    notes: text('notes'),
  },
  (table) => [index('session_exercises_session_idx').on(table.sessionId)],
);

export const sets = sqliteTable(
  'sets',
  {
    id: text('id').primaryKey(),
    sessionExerciseId: text('session_exercise_id')
      .notNull()
      .references(() => sessionExercises.id, { onDelete: 'cascade' }),
    setNumber: integer('set_number').notNull(),
    /** Kilograms. Never a display unit. */
    weightKg: real('weight_kg').notNull(),
    reps: integer('reps').notNull(),
    rir: integer('rir'),
    isWarmup: integer('is_warmup', { mode: 'boolean' }).notNull().default(false),
    completedAt: text('completed_at').notNull(),
  },
  (table) => [
    index('sets_session_exercise_idx').on(table.sessionExerciseId),
    index('sets_completed_at_idx').on(table.completedAt),
  ],
);

/**
 * Timed sets (duration, optional rounds) with no weight or reps.
 *
 * A separate table instead of relaxing `sets.weight_kg` / `sets.reps`: those
 * columns are NOT NULL, SQLite cannot drop that in place, and a rebuild of the
 * table every record and history screen depends on is not worth the risk. This
 * way `sets` is never touched and nothing that reads it can see a timed set.
 */
export const timedSets = sqliteTable(
  'timed_sets',
  {
    id: text('id').primaryKey(),
    sessionExerciseId: text('session_exercise_id')
      .notNull()
      .references(() => sessionExercises.id, { onDelete: 'cascade' }),
    setNumber: integer('set_number').notNull(),
    durationSeconds: integer('duration_seconds').notNull(),
    rounds: integer('rounds'),
    /** The routine's timed block this set finished, or null. */
    blockName: text('block_name'),
    completedAt: text('completed_at').notNull(),
  },
  (table) => [index('timed_sets_session_exercise_idx').on(table.sessionExerciseId)],
);

export const personalRecords = sqliteTable(
  'personal_records',
  {
    id: text('id').primaryKey(),
    exerciseId: text('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    value: real('value').notNull(),
    setId: text('set_id')
      .notNull()
      .references(() => sets.id, { onDelete: 'cascade' }),
    achievedAt: text('achieved_at').notNull(),
  },
  (table) => [
    uniqueIndex('personal_records_exercise_kind_unique').on(table.exerciseId, table.kind),
  ],
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

/**
 * Routines the lifter saved. `exerciseNames` is a JSON array in one text column:
 * the list is ordered, owned by the routine and never queried by exercise, so a
 * join table would add writes without answering any question.
 */
export const savedRoutines = sqliteTable('saved_routines', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  subtitle: text('subtitle').notNull(),
  level: text('level').notNull(),
  goal: text('goal').notNull(),
  equipment: text('equipment').notNull(),
  exerciseNames: text('exercise_names').notNull(),
  createdAt: text('created_at').notNull(),
  /**
   * JSON array of `RoutineExerciseTarget`. Nullable and added later: rows saved
   * before targets existed hold null and read as "no targets".
   */
  targets: text('targets'),
  /** JSON array of `TimedBlock`, nullable for the same reason as `targets`. */
  timedBlocks: text('timed_blocks'),
});

/**
 * The weekly plan: one routine id per weekday (1 = Monday ... 7 = Sunday).
 * `routine_id` is not a foreign key: it may name a catalogue program as well as
 * a saved routine, and a deleted routine must not block anything.
 */
export const weeklyPlan = sqliteTable('weekly_plan', {
  weekday: integer('weekday').primaryKey(),
  routineId: text('routine_id').notNull(),
});

/**
 * One body weight per local calendar day. `day` is `YYYY-MM-DD` so it sorts
 * lexicographically and is unique: recording a day again replaces its value.
 */
export const bodyWeights = sqliteTable(
  'body_weights',
  {
    id: text('id').primaryKey(),
    day: text('day').notNull(),
    /** Kilograms. Never a display unit. */
    weightKg: real('weight_kg').notNull(),
    recordedAt: text('recorded_at').notNull(),
  },
  (table) => [uniqueIndex('body_weights_day_unique').on(table.day)],
);
