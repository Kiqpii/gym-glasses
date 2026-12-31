// Ready-made workouts to start from. Weights are left empty on purpose: only
// the user knows what is right for them.
const e = (name, sets, reps, rest) => ({ name, sets, reps, rest });

export const TEMPLATES = [
  { name: 'Full body', about: 'The big lifts, for two or three days a week', exercises: [e('Squat', 3, 8, 120), e('Bench press', 3, 8, 90), e('Bent-over row', 3, 10, 90), e('Overhead press', 3, 10, 90), e('Plank (seconds)', 3, 40, 45)] },
  { name: 'Push', about: 'Chest, shoulders and triceps', exercises: [e('Bench press', 4, 8, 120), e('Incline press', 3, 10, 90), e('Lateral raise', 3, 15, 60), e('Triceps pushdown', 3, 12, 60)] },
  { name: 'Pull', about: 'Back and biceps', exercises: [e('Deadlift', 3, 5, 150), e('Lat pulldown', 3, 10, 90), e('Seated row', 3, 10, 90), e('Biceps curl', 3, 12, 60)] },
  { name: 'Legs', about: 'Thighs, glutes and calves', exercises: [e('Squat', 4, 8, 120), e('Romanian deadlift', 3, 10, 90), e('Leg press', 3, 12, 90), e('Calf raise', 4, 15, 45)] },
  { name: 'At home', about: 'No equipment', exercises: [e('Squat', 3, 15, 45), e('Push-up', 3, 10, 60), e('Lunge', 3, 12, 45), e('Glute bridge', 3, 15, 45), e('Plank (seconds)', 3, 30, 45)] },
];

/** Suggestions while typing an exercise name. */
export const NAMES = [...new Set([...TEMPLATES.flatMap((t) => t.exercises.map((x) => x.name)), 'Pull-up', 'Chin-up', 'Dip', 'Hip thrust', 'Leg curl', 'Leg extension', 'Cable fly', 'Face pull', 'Hammer curl', 'Front squat', 'Bulgarian split squat', 'Dumbbell press', 'Shrug', 'Crunch', 'Hanging leg raise', 'Kettlebell swing'])].sort();
