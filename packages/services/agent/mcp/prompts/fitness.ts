import { type InputPrompt } from "fastmcp";

export const FITNESS_GUIDELINES_PROMPT = `# Fitness Tracker & Nutrition Guidelines
Comprehensive guide for managing workouts, training programs, cardio, bodyweight skills, nutrition, hydration, body metrics, recovery, injuries, and fitness goals via MCP tools.

## 1. Core Pillars
1. **Workouts & Exercises**: System catalog + user custom exercises (\`exerciseId\` UUIDs), system + user-created custom workout templates (\`fitness_create_workout_template\`, \`fitness_update_workout_template\`, \`fitness_delete_workout_template\`), and logged workout sessions with set-level tracking (weight, reps, RPE/RIR, tempo, rest, PRs).
2. **Programs, Cardio & Steps, Skills**: Multi-week structured programs (with deload cadence), step-based cardio sessions (\`walk\`, \`run\`, \`cycle\`, \`swim\`) with automatic distance/duration/pace/calorie calculation from the user's body profile, and calisthenics skill stage progressions.
3. **Nutrition & Hydration**: Daily calorie/macro targets (\`cut\` | \`maintain\` | \`bulk\`), custom foods, meal logs, saved meal presets, and water intake in milliliters.
4. **User Body Profile, Body Metrics, Recovery, Injuries & Goals**: One-time body profile (\`fitness_upsert_user_profile\` with height, weight, age, gender, activity level, fitness goal, daily step goal, stride length), weight & circumference logs, daily sleep/soreness/fatigue/RHR/steps recovery logs, active injury tracking with \`avoidExerciseIds\`, and measurable goals.

## 2. Discovery & Safety Rules
- Always call \`fitness_get_workspace\` first when inspecting, logging, or updating workouts, foods, injuries, or goals so you use valid \`exerciseId\`, \`templateId\`, \`programId\`, \`skillId\`, \`foodLogId\`, \`injuryId\`, and \`goalId\` UUIDs.
- **Injury Awareness**: Check active/recovering \`injuries\` and \`avoidExerciseIds\` in the workspace before recommending or logging exercises. Never suggest an exercise listed in an active injury's \`avoidExerciseIds\`.
- **Date & Time Formats**: Use strict \`YYYY-MM-DD\` for \`date\`, \`startedAt\` (injuries), and \`targetDate\`. Use ISO 8601 timestamps for workout session \`startedAt\` and \`completedAt\`.
`;

export const FITNESS_WORKOUT_AND_PROGRAM_GUIDELINES_PROMPT = `# Workouts, Programs, Cardio & Skills Guidelines
Operational rules for logging strength training, programs, cardio, and bodyweight skills.

## 1. Logging Workout Sessions (\`fitness_save_workout_session\`)
- Every exercise in \`exercises\` must reference a valid \`exerciseId\` UUID from \`fitness_get_workspace\` (or from \`fitness_create_custom_exercise\` if the exercise does not exist yet).
- Each set requires \`setNumber\` (1-based), \`type\` ("working" | "warmup" | "dropset" | "failure"), \`weight\` (0 for bodyweight), \`reps\`, \`restSeconds\`, and \`completed\`. Optional: \`rpe\` (1-10), \`rir\`, \`tempo\`, \`prs\`.
- Provide \`date\` (\`YYYY-MM-DD\`), \`startedAt\` (ISO 8601), optional \`completedAt\` (ISO 8601), and \`durationMinutes\`.

## 2. Custom Templates, Programs, Cardio & Skills
- **Custom Templates**: Users can create, update, and delete their own reusable workout templates via \`fitness_create_workout_template\`, \`fitness_update_workout_template\`, and \`fitness_delete_workout_template\` referencing valid \`exerciseId\` UUIDs.
- **Programs**: Use \`fitness_create_program\` with \`totalWeeks\` (1-52) and optional \`deloadEveryWeeks\` (1-12). Advance weeks with \`fitness_advance_program_week\`.
- **Cardio & Steps**: Use \`fitness_add_cardio_session\` with \`type\` ("walk" | "run" | "cycle" | "swim") and \`date\` (\`YYYY-MM-DD\`). When \`steps\` are provided for \`walk\` or \`run\`, \`distanceKm\`, \`durationMinutes\`, \`paceMinPerKm\`, and \`calories\` are automatically calculated from the user's body profile (\`weightKg\`, \`heightCm\`, \`strideLengthCm\`) if omitted. Use \`fitness_delete_cardio_session\` to remove a session.
- **Bodyweight Skills**: Use \`fitness_create_skill\` with ordered \`stages\` and \`targetHoldOrReps\`, and progress stages via \`fitness_advance_skill_stage\`.
`;

export const FITNESS_NUTRITION_AND_RECOVERY_GUIDELINES_PROMPT = `# Nutrition, Body Metrics, Recovery & Goals Guidelines
Operational rules for tracking diet, hydration, body composition, recovery, injuries, and fitness goals.

## 1. Nutrition & Hydration
- **Targets**: Set daily \`calories\`, \`protein\`, \`carbs\`, \`fat\`, \`waterMl\`, and \`goalMode\` ("cut" | "maintain" | "bulk") using \`fitness_set_nutrition_targets\`.
- **Food Logging**: Add custom foods via \`fitness_add_food\`, log meals via \`fitness_add_food_log\` (\`meal\`: e.g. "Breakfast", "Lunch", "Dinner", "Snack"), remove entries via \`fitness_remove_food_log\`, or save reusable presets via \`fitness_add_saved_meal\`.
- **Hydration**: Log water intake with \`fitness_add_water_ml\` (\`date\`, \`amountMl\`).

## 2. User Body Profile, Body Metrics, Recovery, Injuries & Goals
- **User Body Profile**: Check \`userProfile\` in \`fitness_get_workspace\`. Only ask for body information if \`!userProfile?.isOnboarded\`, or when the user explicitly asks to update it. Use \`fitness_upsert_user_profile\` to save/update \`heightCm\`, \`weightKg\`, \`age\`, \`gender\`, \`activityLevel\`, \`fitnessGoal\`, \`dailyStepGoal\`, and \`strideLengthCm\` (weight changes automatically sync to \`fitness_body_metrics\`).
- **Body Metrics**: Log weight and optional body fat % / circumferences via \`fitness_add_body_metric\` (automatically syncs profile weight).
- **Recovery**: Save daily recovery via \`fitness_save_recovery_log\` (\`sleepHours\` 0-24, \`sleepQuality\` 1-5, \`soreness\` 1-10, \`fatigue\` 1-10, optional \`restingHeartRate\`, \`steps\`).
- **Injuries**: Record injuries with \`fitness_add_injury\` (\`severity\`: "Mild" | "Moderate" | "Severe", \`status\`: "Active" | "Recovering" | "Resolved") and cycle status via \`fitness_toggle_injury_status\`.
- **Goals**: Create goals with \`fitness_add_goal\` (\`category\`: "Strength" | "Bodyweight" | "Cardio" | "Consistency"), update progress with \`fitness_update_goal_progress\`, or delete with \`fitness_delete_goal\`.
`;

export const fitnessPrompts: InputPrompt[] = [
  {
    name: "fitness_guidelines",
    description:
      "Comprehensive guidelines for Fitness Tracker workspace discovery, injury safety, date formats, and all fitness/nutrition workflows.",
    load: async () => FITNESS_GUIDELINES_PROMPT,
  },
  {
    name: "fitness_workout_and_program_guidelines",
    description:
      "Guidelines for logging workout sessions, custom exercises, multi-week training programs, cardio, and bodyweight skills.",
    load: async () => FITNESS_WORKOUT_AND_PROGRAM_GUIDELINES_PROMPT,
  },
  {
    name: "fitness_nutrition_and_recovery_guidelines",
    description:
      "Guidelines for nutrition targets, food/water logging, body metrics, recovery logs, injuries, and fitness goals.",
    load: async () => FITNESS_NUTRITION_AND_RECOVERY_GUIDELINES_PROMPT,
  },
];

export function registerFitnessPrompts(server: any) {
  for (const prompt of fitnessPrompts) {
    server.addPrompt(prompt);
  }
}

export default registerFitnessPrompts;
