import React, { useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { EASE_SHEET, springSheet } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow } from '../theme/tokens';

interface SpringSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxHeightPercent?: number;
}

/**
 * GPU-only bottom sheet following animate-expo rules:
 * - transform + opacity only (no background tree scaling)
 * - EASE_SHEET curve (0.32, 0.72, 0, 1) — never ease-in
 * - Drag-to-dismiss with velocity OR distance threshold + velocity handoff + rubber-band resistance
 * - ReduceMotion.System baked in
 * - Locked cleanly inside the 398×856 phone frame on desktop web
 */
export function SpringSheet({
  visible,
  onClose,
  children,
  maxHeightPercent = 0.72,
}: SpringSheetProps) {
  const { palette } = useTheme();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const isDesktopWeb = Platform.OS === 'web' && width > 480;

  const translateY = useSharedValue(reduced ? 0 : 280);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      translateY.set(reduced ? 0 : 240);
      backdropOpacity.set(0);
      translateY.set(
        reduced
          ? 0
          : withTiming(0, {
              duration: 240,
              easing: EASE_SHEET,
              reduceMotion: ReduceMotion.System,
            })
      );
      backdropOpacity.set(
        withTiming(1, { duration: 180, easing: EASE_SHEET, reduceMotion: ReduceMotion.System })
      );
    }
  }, [visible, reduced, translateY, backdropOpacity]);

  const dismiss = () => {
    Haptics.selectionAsync();
    backdropOpacity.set(
      withTiming(0, { duration: 150, easing: EASE_SHEET, reduceMotion: ReduceMotion.System })
    );
    if (reduced) {
      onClose();
      return;
    }
    translateY.set(
      withTiming(
        280,
        { duration: 180, easing: EASE_SHEET, reduceMotion: ReduceMotion.System },
        (finished) => {
          if (finished) {
            runOnJS(onClose)();
          }
        }
      )
    );
  };

  const dragGesture = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => {
      if (e.translationY > 0) {
        translateY.set(e.translationY);
      } else {
        // Rubber-band resistance against top boundary
        translateY.set(e.translationY * 0.14);
      }
    })
    .onEnd((e) => {
      if (e.translationY > 80 || e.velocityY > 620) {
        backdropOpacity.set(
          withTiming(0, { duration: 140, easing: EASE_SHEET, reduceMotion: ReduceMotion.System })
        );
        translateY.set(
          withTiming(
            320,
            { duration: 165, easing: EASE_SHEET, reduceMotion: ReduceMotion.System },
            (finished) => {
              if (finished) {
                runOnJS(onClose)();
              }
            }
          )
        );
      } else {
        translateY.set(withSpring(0, springSheet(e.velocityY)));
      }
    });

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropAnimStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  if (!visible) return null;

  const frameMaxHeight = Math.round(
    (isDesktopWeb ? Math.min(height - 36, 856) : height) * maxHeightPercent
  );

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={dismiss}>
      <View style={[styles.outerStage, isDesktopWeb && styles.outerStageDesktop]}>
        <View
          style={[
            styles.frameContainer,
            isDesktopWeb && styles.frameContainerDesktop,
          ]}
        >
          <Animated.View style={[styles.backdrop, backdropAnimStyle]}>
            <Pressable style={styles.flex} onPress={dismiss} />
          </Animated.View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            pointerEvents="box-none"
            style={styles.sheetAnchor}
          >
            <GestureDetector gesture={dragGesture}>
              <Animated.View
                style={[
                  styles.sheet,
                  cardShadow(palette),
                  sheetAnimStyle,
                  {
                    maxHeight: frameMaxHeight,
                    backgroundColor: palette.surfaceElevated,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Pressable onPress={dismiss} style={styles.handleWrap} hitSlop={10}>
                  <View style={[styles.handle, { backgroundColor: palette.borderStrong }]} />
                </Pressable>
                {children}
              </Animated.View>
            </GestureDetector>
          </KeyboardAvoidingView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  outerStage: {
    flex: 1,
  },
  outerStageDesktop: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },
  frameContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  frameContainerDesktop: {
    width: 398,
    height: '100%',
    maxHeight: 856,
    borderRadius: 36,
    overflow: 'hidden',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(10, 12, 18, 0.24)',
  },
  sheetAnchor: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 10,
    paddingBottom: 12,
  },
  sheet: {
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingBottom: 18,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 34,
    height: 4,
    borderRadius: 2,
  },
});
