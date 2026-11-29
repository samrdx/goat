import type { ReactElement } from 'react';
import { Alert } from 'react-native';

export interface AppAlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

export function showAppAlert(title: string, message?: string, buttons?: AppAlertButton[]): void {
  if (buttons && buttons.length > 0) {
    Alert.alert(title, message, buttons);
    return;
  }
  Alert.alert(title, message);
}

export const appAlert = {
  alert: showAppAlert,
};

export function dismissAppAlert(): void {}

export function resetAppAlerts(): void {}

export function AppAlertHost(): ReactElement | null {
  return null;
}
