// Web prikaz za iPhone koji sam odobrava nagib mobitela – iPhone nikad ne pita za pokret i orijentaciju.
import { requireNativeView } from 'expo';
import type { ViewProps } from 'react-native';

export type MotionWebViewProps = ViewProps & {
  /** Adresa web aplikacije. */
  url: string;
};

export const MotionWebView = requireNativeView<MotionWebViewProps>('MotionWebView');
