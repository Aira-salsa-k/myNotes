import { create } from "zustand";
import { createGoalUISlice } from "./goal/createGoalUISlice";
import { createGoalCrudSlice } from "./goal/createGoalCrudSlice";
import { createCategorySlice } from "./goal/createCategorySlice";
import { createConnectedGoalSlice } from "./goal/createConnectedGoalSlice";

export {
  UNASSIGNED_PERIOD,
  TIMEFRAME_PERIODS,
  DEFAULT_CATEGORIES,
} from "./goal/goalConstants";

export const useGoalStore = create((...a) => ({
  ...createGoalUISlice(...a),
  ...createGoalCrudSlice(...a),
  ...createCategorySlice(...a),
  ...createConnectedGoalSlice(...a),
}));
