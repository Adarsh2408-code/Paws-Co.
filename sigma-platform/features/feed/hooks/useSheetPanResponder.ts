import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import {
  State,
  type PanGestureHandlerGestureEvent,
  type PanGestureHandlerStateChangeEvent,
} from "react-native-gesture-handler";

type Params = {
  translateY: Animated.Value;
  /** Reset scroll-at-top when sheet opens */
  visible: boolean;
  openY?: number;
  offY: number;
  closeThreshold?: number;
  /** Min downward velocity (pts/s) to dismiss */
  velocityClose?: number;
  closeSheet: () => void;
};

/**
 * Pan gesture for bottom sheets using RNGH `PanGestureHandler` (works with Modal + ScrollView).
 * Pan is enabled only while the inner list scroll offset is at the top (`listScrollY <= 1`).
 */
export function useSheetPanResponder({
  translateY,
  visible,
  openY = 0,
  offY,
  closeThreshold = 120,
  velocityClose = 900,
  closeSheet,
}: Params) {
  const [listScrollY, setListScrollY] = useState(0);
  const dragStart = useRef(0);
  const translateRef = useRef(openY);
  const maxOvershootUp = 28;

  useEffect(() => {
    translateRef.current = openY;
  }, [openY]);

  useEffect(() => {
    const id = translateY.addListener(({ value }) => {
      translateRef.current = value;
    });
    return () => translateY.removeListener(id);
  }, [translateY]);

  useEffect(() => {
    if (visible) setListScrollY(0);
  }, [visible]);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = Math.max(0, e.nativeEvent.contentOffset.y);
    setListScrollY(y);
  }, []);

  const onGestureEvent = useCallback(
    (e: PanGestureHandlerGestureEvent) => {
      const ty = e.nativeEvent.translationY;
      const next = Math.max(-maxOvershootUp, Math.min(offY, dragStart.current + ty));
      translateY.setValue(next);
      translateRef.current = next;
    },
    [translateY, offY],
  );

  const onHandlerStateChange = useCallback(
    (e: PanGestureHandlerStateChangeEvent) => {
      const { state, velocityY } = e.nativeEvent;
      if (state === State.BEGAN) {
        dragStart.current = translateRef.current;
      }
      if (state === State.END || state === State.CANCELLED) {
        const val = translateRef.current;
        const vy = velocityY ?? 0;
        const dismiss = val > closeThreshold || vy > velocityClose;
        if (dismiss) {
          closeSheet();
        } else {
          Animated.spring(translateY, {
            toValue: openY,
            useNativeDriver: true,
            friction: 8,
            tension: 68,
          }).start(({ finished }) => {
            if (finished) translateRef.current = openY;
          });
        }
      }
    },
    [closeThreshold, velocityClose, closeSheet, openY, translateY],
  );

  const panEnabled = listScrollY <= 1;

  return {
    panEnabled,
    onScroll,
    onGestureEvent,
    onHandlerStateChange,
  };
}
