import type { Fine, Targets } from "../lib/anatomy";

/**
 * Hand-reviewed main/helper muscles for the exercises the user trains (from their own
 * workout history), assigned from standard exercise anatomy. These win over the
 * automatic mapping. Keyed by HADMEX exercise id.
 */
const T = (primary: Fine[], secondary: Fine[] = []): Targets => ({ primary, secondary });

const same = (ids: string[], t: Targets) => Object.fromEntries(ids.map((id) => [id, t]));

export const manualTargets: Record<string, Targets> = {
  // Forearms
  ...same(
    ["Cable_Wrist_Curl", "Seated_Dumbbell_Palms-Up_Wrist_Curl", "Seated_Palm-Up_Barbell_Wrist_Curl", "Palms-Up_Barbell_Wrist_Curl_Over_A_Bench", "Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench"],
    T(["forearms"])
  ),
  ...same(["Reverse_Cable_Curl", "Reverse_Barbell_Curl", "Standing_Dumbbell_Reverse_Curl"], T(["forearms", "biceps"])),

  // Biceps
  ...same(["Barbell_Curl", "Standing_Biceps_Cable_Curl", "Wide-Grip_Standing_Barbell_Curl", "Close-Grip_Standing_Barbell_Curl", "EZ-Bar_Curl"], T(["biceps"], ["forearms"])),
  ...same(["Incline_Dumbbell_Curl", "Alternate_Incline_Dumbbell_Curl", "Dumbbell_Prone_Incline_Curl", "Flexor_Incline_Dumbbell_Curls"], T(["biceps"], ["forearms"])),
  ...same(["Hammer_Curls", "Alternate_Hammer_Curl", "Cross_Body_Hammer_Curl", "Cable_Hammer_Curls_-_Rope_Attachment", "Incline_Hammer_Curls"], T(["biceps", "forearms"])),

  // Triceps
  ...same(["Triceps_Pushdown", "Triceps_Pushdown_-_Rope_Attachment", "Triceps_Pushdown_-_V-Bar_Attachment", "Reverse_Grip_Triceps_Pushdown"], T(["triceps"])),
  ...same(["Cable_Rope_Overhead_Triceps_Extension", "Triceps_Overhead_Extension_with_Rope"], T(["triceps"])),
  Tricep_Dumbbell_Kickback: T(["triceps"], ["delt_rear"]),

  // Back
  ...same(["Wide-Grip_Lat_Pulldown", "Close-Grip_Front_Lat_Pulldown", "V-Bar_Pulldown", "Full_Range-Of-Motion_Lat_Pulldown"], T(["lats"], ["biceps", "upper_back", "delt_rear", "forearms"])),
  ...same(["Seated_Cable_Rows", "Leverage_Iso_Row"], T(["upper_back", "lats"], ["biceps", "delt_rear", "forearms"])),
  Leverage_High_Row: T(["upper_back", "lats"], ["delt_rear", "biceps"]),
  Low_Pulley_Row_To_Neck: T(["upper_back", "delt_rear"], ["traps", "biceps"]),
  Hyperextensions_Back_Extensions: T(["lower_back"], ["glutes", "hamstrings"]),
  Dumbbell_Shrug: T(["traps"], ["forearms"]),

  // Shoulders
  ...same(["Side_Lateral_Raise", "Seated_Side_Lateral_Raise", "Cable_Seated_Lateral_Raise", "Lying_One-Arm_Lateral_Raise", "One-Arm_Incline_Lateral_Raise", "Lateral_Raise_-_With_Bands"], T(["delt_side"], ["delt_front", "traps"])),
  ...same(["Face_Pull"], T(["delt_rear"], ["upper_back", "traps"])),
  ...same(["Reverse_Machine_Flyes", "Reverse_Flyes", "Cable_Rear_Delt_Fly"], T(["delt_rear"], ["upper_back", "traps"])),
  ...same(
    ["Dumbbell_Shoulder_Press", "Smith_Machine_Overhead_Shoulder_Press", "Leverage_Shoulder_Press", "Barbell_Shoulder_Press", "Seated_Cable_Shoulder_Press", "Machine_Shoulder_Military_Press"],
    T(["delt_front"], ["delt_side", "triceps", "traps"])
  ),

  // Chest
  ...same(
    ["Smith_Machine_Incline_Bench_Press", "Barbell_Incline_Bench_Press_-_Medium_Grip", "Incline_Dumbbell_Press", "Leverage_Incline_Chest_Press", "Hammer_Grip_Incline_DB_Bench_Press", "Incline_Cable_Chest_Press"],
    T(["chest_upper"], ["delt_front", "triceps", "chest"])
  ),
  ...same(["Butterfly", "Cable_Crossover", "Dumbbell_Flyes"], T(["chest"], ["chest_upper", "delt_front"])),
  Low_Cable_Crossover: T(["chest_upper"], ["chest", "delt_front"]),

  // Legs
  ...same(["Leg_Extensions", "Single-Leg_Leg_Extension"], T(["quads"])),
  ...same(["Lying_Leg_Curls", "Seated_Leg_Curl"], T(["hamstrings"], ["calves"])),
  ...same(["Seated_Calf_Raise", "Barbell_Seated_Calf_Raise", "Standing_Calf_Raises", "Smith_Machine_Calf_Raise", "Rocking_Standing_Calf_Raise"], T(["calves"])),
  Thigh_Abductor: T(["abductors"], ["glutes"]),
  ...same(["Thigh_Adductor", "Cable_Hip_Adduction"], T(["adductors"])),
  Romanian_Deadlift: T(["hamstrings", "glutes"], ["lower_back", "forearms", "traps"]),
  ...same(["Leg_Press", "Narrow_Stance_Leg_Press"], T(["quads"], ["glutes", "adductors", "hamstrings"])),
  Barbell_Hip_Thrust: T(["glutes"], ["hamstrings", "adductors"]),
  ...same(["Glute_Kickback", "One-Legged_Cable_Kickback"], T(["glutes"], ["hamstrings"])),
  Hamstring_Stretch: T(["hamstrings"], ["calves", "lower_back"]),

  // Core
  Alternate_Heel_Touchers: T(["obliques"], ["abs"]),
  Russian_Twist: T(["obliques"], ["abs"]),
  Pallof_Press: T(["obliques"], ["abs"]),
  "Cross-Body_Crunch": T(["obliques", "abs"]),
  Air_Bike: T(["abs", "obliques"]),
  ...same(["Hanging_Leg_Raise", "Flat_Bench_Lying_Leg_Raise"], T(["abs"], ["obliques"])),
  ...same(["Ab_Crunch_Machine", "Cable_Crunch", "Standing_Rope_Crunch", "Crunches"], T(["abs"], ["obliques"])),
  Plank: T(["abs"], ["obliques", "delt_front"]),

  // HADMEX extras (exercises the open dataset lacked)
  "hx-Barbell_Sumo_Squat": T(["glutes", "adductors", "quads"], ["hamstrings", "lower_back", "abs"]),
  "hx-Tibialis_Raise": T(["tibialis"]),
  "hx-Cable_One_Arm_Serratus_Punch": T(["serratus"], ["delt_front", "obliques"]),
  "hx-Seated_Leg_Raise_Crunch_Machine": T(["abs"], ["obliques"]),

  // Conditioning
  Battling_Ropes: T(["delt_front"], ["delt_side", "forearms", "abs"]),
};
