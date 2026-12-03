import { Easing, ReduceMotion } from 'react-native-reanimated';

/**
 * Emil Kowalski animate-expo canonical curves & designer spring parameters.
 * No approximated bezier values; reduced motion ships with every animation.
 */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
export const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1);

export const PRESS_IN_TIMING = {
  duration: 110,
  easing: EASE_OUT,
  reduceMotion: ReduceMotion.System,
};

export const PRESS_OUT_TIMING = {
  duration: 140,
  easing: EASE_OUT,
  reduceMotion: ReduceMotion.System,
};

export const SPRING_SETTLE = {
  duration: 340,
  dampingRatio: 1,
  reduceMotion: ReduceMotion.System,
};

export const SPRING_LENS = {
  duration: 280,
  dampingRatio: 0.88,
  reduceMotion: ReduceMotion.System,
};

export function springAfterDrag(velocity = 0) {
  return {
    duration: 360,
    dampingRatio: 0.82,
    velocity,
    reduceMotion: ReduceMotion.System,
  };
}

export function springSheet(velocity = 0) {
  return {
    duration: 300,
    dampingRatio: 0.88,
    overshootClamping: true,
    velocity,
    reduceMotion: ReduceMotion.System,
  };
}

export const PRESS_RETENTION = { top: 12, bottom: 12, left: 12, right: 12 };
