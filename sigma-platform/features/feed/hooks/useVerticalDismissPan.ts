import { useCallback, useEffect, useRef } from "react";
import { Animated } from "react-native";
import {
  State,
  type PanGestureHandlerGestureEvent,
  type PanGestureHandlerStateChangeEvent,
} from "react-native-gesture-handler";

type Params = {
  translateY: Animated.Value;
  maxTranslate: number;
  closeThreshold: number;
  velocityClose: number;
  onDismiss: () => void;
};

/**
 * Full-screen vertical drag: pull **down** to translate content, release to dismiss or snap back.
 */
export function useVerticalDismissPan({
  translateY,
  maxTranslate,
  closeThreshold,
  velocityClose,
  onDismiss,
}: Params) {
  const dragStart = useRef(0);
  const translateRef = useRef(0);

  useEffect(() => {
    const id = translateY.addListener(({ value }) => {
      translateRef.current = value;
    });
    return () => translateY.removeListener(id);
  }, [translateY]);

  const onGestureEvent = useCallback(
    (e: PanGestureHandlerGestureEvent) => {
      const ty = e.nativeEvent.translationY;
      const raw = dragStart.current + ty;
      const next = Math.max(0, Math.min(maxTranslate, raw));
      translateY.setValue(next);
      translateRef.current = next;
    },
    [translateY, maxTranslate],
  );

  const onHandlerStateChange = useCallback(
    (e: PanGestureHandlerStateChangeEvent) => {
      const { state, velocityY } = e.nativeEvent;
      const vy = velocityY ?? 0;
      if (state === State.BEGAN) {
        dragStart.current = translateRef.current;
      }
      if (state === State.END || state === State.CANCELLED) {
        const val = translateRef.current;
        const dismiss = val > closeThreshold || vy > velocityClose;
        if (dismiss) {
          Animated.timing(translateY, {
            toValue: maxTranslate,
            duration: 220,
            useNativeDriver: true,
          }).start(({ finished }) => {
            if (finished) onDismiss();
          });
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            friction: 8,
            tension: 68,
          }).start(({ finished }) => {
            if (finished) translateRef.current = 0;
          });
        }
      }
    },
    [closeThreshold, velocityClose, maxTranslate, onDismiss, translateY],
  );

  return { onGestureEvent, onHandlerStateChange };
}
