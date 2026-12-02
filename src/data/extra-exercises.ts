import type { CatalogExercise } from "../db";

/**
 * Exercises HADMEX adds to the free-exercise-db catalog (the user trains these and the
 * open dataset doesn't have them). Written for HADMEX; no photos, so the muscle map and
 * the YouTube link carry the visuals.
 */
export const EXTRA_EXERCISES: CatalogExercise[] = [
  {
    id: "hx-Barbell_Sumo_Squat",
    name: "Barbell Sumo Squat",
    type: "weight_reps",
    equipment: "barbell",
    primary: ["glutes", "adductors", "quadriceps"],
    secondary: ["hamstrings", "lower back"],
    level: "intermediate",
    force: "push",
    category: "strength",
    images: 0,
    steps: [
      "Set the bar on your upper back. Stand with feet wider than shoulder width, toes turned out about 30–45°.",
      "Brace your core, keep your chest up and push your knees out in line with your toes.",
      "Sit down between your heels until your thighs are about parallel to the floor.",
      "Drive through your whole foot, squeeze your glutes and inner thighs, and stand back up.",
    ],
  },
  {
    id: "hx-Tibialis_Raise",
    name: "Tibialis Raise",
    type: "bodyweight",
    equipment: "body only",
    primary: ["calves"],
    secondary: [],
    level: "beginner",
    force: "pull",
    category: "strength",
    images: 0,
    steps: [
      "Lean your back against a wall with your heels about a foot in front of you, legs straight.",
      "Keeping your heels on the floor, pull your toes up toward your shins as high as you can.",
      "Pause for a second at the top, then lower your toes slowly without letting them slap down.",
      "To add load, hold a dumbbell between your feet or use a tibialis machine.",
    ],
  },
  {
    id: "hx-Cable_One_Arm_Serratus_Punch",
    name: "Cable One-Arm Serratus Punch",
    type: "weight_reps",
    equipment: "cable",
    primary: ["shoulders"],
    secondary: ["abdominals"],
    level: "beginner",
    force: "push",
    category: "strength",
    images: 0,
    steps: [
      "Set a cable at chest height and stand facing away from it, holding the handle in one hand with the elbow straight in front of you.",
      "Keep the arm straight and let the shoulder blade slide back so the hand moves toward the machine a few centimetres.",
      "Punch forward by pushing the shoulder blade around your ribcage, reaching as far as you can without bending the elbow.",
      "Hold briefly, return slowly, and finish all reps before switching arms.",
    ],
  },
  {
    id: "hx-Seated_Leg_Raise_Crunch_Machine",
    name: "Seated Leg Raise Crunch (Machine)",
    type: "weight_reps",
    equipment: "machine",
    primary: ["abdominals"],
    secondary: [],
    level: "beginner",
    force: "pull",
    category: "strength",
    images: 0,
    steps: [
      "Sit in the machine with your back against the pad and hold the handles. Set your legs on the roller.",
      "Exhale and curl your knees up toward your chest while rounding your lower back slightly into the pad.",
      "Squeeze your abs at the top for a second.",
      "Lower your legs slowly under control until your abs are stretched, then repeat.",
    ],
  },
];
