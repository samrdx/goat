import { createElement, type ReactElement, useSyncExternalStore } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from './components/Button';
import { color, font, fontSize, lineHeight, radius, size, space } from './theme';

export interface AppAlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

type ActiveAlert =
  | {
      id: number;
      kind: 'notice';
      title: string;
      message?: string;
    }
  | {
      id: number;
      kind: 'confirm';
      title: string;
      message?: string;
      buttons: AppAlertButton[];
    };

const EPHEMERAL_DURATION_MS = 4000;

let nextAlertId = 0;
let currentAlert: ActiveAlert | null = null;
let autoDismissTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ActiveAlert | null {
  return currentAlert;
}

function clearTimer(): void {
  if (autoDismissTimer !== null) {
    clearTimeout(autoDismissTimer);
    autoDismissTimer = null;
  }
}

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

function dismissById(id: number): void {
  if (currentAlert?.id !== id) return;
  clearTimer();
  currentAlert = null;
  notify();
}

export function dismissAppAlert(): void {
  if (!currentAlert) return;
  clearTimer();
  currentAlert = null;
  notify();
}

export function resetAppAlerts(): void {
  clearTimer();
  if (currentAlert !== null) {
    currentAlert = null;
    notify();
  }
}

export function showAppAlert(title: string, message?: string, buttons?: AppAlertButton[]): void {
  clearTimer();
  const id = ++nextAlertId;

  if (buttons && buttons.length > 0) {
    currentAlert = {
      id,
      kind: 'confirm',
      title,
      message,
      buttons,
    };
    notify();
    return;
  }

  currentAlert = {
    id,
    kind: 'notice',
    title,
    message,
  };
  autoDismissTimer = setTimeout(() => {
    dismissById(id);
  }, EPHEMERAL_DURATION_MS);
  notify();
}

export const appAlert = {
  alert: showAppAlert,
};

export function AppAlertHost(): ReactElement | null {
  const activeAlert = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  if (!activeAlert) {
    return null;
  }

  if (activeAlert.kind === 'confirm') {
    const active = activeAlert;
    const cancelBtn = active.buttons.find((b) => b.style === 'cancel');
    const handleCancel = () => {
      dismissById(active.id);
      cancelBtn?.onPress?.();
    };

    return createElement(
      Modal,
      {
        visible: true,
        transparent: true,
        animationType: 'fade',
        onRequestClose: handleCancel,
      },
      createElement(
        View,
        {
          style: styles.modalRoot,
          testID: 'app-alert-confirm',
        },
        createElement(Pressable, {
          accessibilityRole: 'button',
          accessibilityLabel: 'Cerrar',
          testID: 'app-alert-backdrop',
          style: styles.backdrop,
          onPress: handleCancel,
        }),
        createElement(
          View,
          {
            style: styles.dialogCard,
            testID: 'app-alert-dialog',
          },
          createElement(
            Text,
            {
              style: styles.title,
              accessibilityRole: 'header',
              testID: 'app-alert-title',
            },
            active.title,
          ),
          active.message
            ? createElement(
                Text,
                {
                  style: styles.message,
                  testID: 'app-alert-message',
                },
                active.message,
              )
            : null,
          createElement(
            View,
            { style: styles.actions },
            ...active.buttons.map((btn, index) =>
              createElement(Button, {
                key: `${btn.text}-${index}`,
                label: btn.text,
                variant:
                  btn.style === 'destructive'
                    ? 'destructive'
                    : btn.style === 'cancel'
                      ? 'secondary'
                      : 'primary',
                testID:
                  btn.style === 'destructive'
                    ? 'app-alert-confirm-action'
                    : btn.style === 'cancel'
                      ? 'app-alert-cancel-action'
                      : `app-alert-action-${index}`,
                onPress: () => {
                  dismissById(active.id);
                  btn.onPress?.();
                },
              }),
            ),
          ),
        ),
      ),
    );
  }

  const active = activeAlert;
  return createElement(
    View,
    {
      style: styles.toastRoot,
      pointerEvents: 'box-none',
    },
    createElement(
      View,
      {
        style: styles.toastCard,
        accessibilityLiveRegion: 'assertive',
        testID: 'app-alert-toast',
      },
      createElement(
        View,
        { style: styles.toastCopy },
        createElement(
          Text,
          {
            style: styles.toastTitle,
            accessibilityRole: 'header',
            testID: 'app-alert-title',
          },
          active.title,
        ),
        active.message
          ? createElement(
              Text,
              {
                style: styles.toastMessage,
                testID: 'app-alert-message',
              },
              active.message,
            )
          : null,
      ),
      createElement(
        Pressable,
        {
          accessibilityRole: 'button',
          accessibilityLabel: 'Cerrar aviso',
          testID: 'app-alert-dismiss',
          style: styles.dismissButton,
          onPress: () => dismissById(active.id),
        },
        createElement(Text, { style: styles.dismissIcon }, '×'),
      ),
    ),
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
    backgroundColor: color.bg,
    opacity: 0.85,
  },
  dialogCard: {
    backgroundColor: color.surfaceRaised,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: size.hairline,
    borderColor: color.border,
    padding: space.lg,
    paddingBottom: space.xxl,
    gap: space.md,
  },
  title: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
  message: {
    fontFamily: font.body,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  actions: {
    gap: space.sm,
  },
  toastRoot: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    bottom: space.xxl,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: color.surfaceRaised,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.danger,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    gap: space.sm,
  },
  toastCopy: {
    flex: 1,
    gap: space.xxs,
  },
  toastTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  toastMessage: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  dismissButton: {
    width: size.touchMin,
    height: size.touchMin,
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissIcon: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.inkSecondary,
  },
});
