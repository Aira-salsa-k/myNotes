import { create } from "zustand";
import { createTimerSlice } from "./pomodoro/createTimerSlice";
import { createSessionSlice } from "./pomodoro/createSessionSlice";
import { createPomodoroSyncSlice } from "./pomodoro/createPomodoroSyncSlice";

export {
  toLocalDateString,
  buildIsoDateForTarget,
  DEFAULT_WORK_DURATION,
  DEFAULT_BREAK_DURATION,
} from "./pomodoro/pomodoroUtils";

export const usePomodoroStore = create((...a) => ({
  ...createSessionSlice(...a),
  ...createTimerSlice(...a),
  ...createPomodoroSyncSlice(...a),
}));
