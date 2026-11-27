import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { AutoBookSettings, PaymentChannel } from '../types/ledger';
import type { RawPaymentSignal } from '../utils/autoBookParser';

export type AndroidPermissionKey =
  | 'notificationListener'
  | 'accessibilityService'
  | 'overlayWindow'
  | 'batteryOptimizationIgnored';

export interface NativePermissionStatus {
  notificationListener: boolean;
  accessibilityService: boolean;
  overlayWindow: boolean;
  batteryOptimizationIgnored: boolean;
  notificationServiceBound?: boolean;
  accessibilityServiceBound?: boolean;
  lastCaptureSummary?: string;
}

export interface NativeDiagnostics {
  notificationServiceBound: boolean;
  accessibilityServiceBound: boolean;
  lastCaptureSummary: string;
}

export interface NativePaymentEvent {
  id?: string;
  channel: Exclude<PaymentChannel, 'manual'>;
  rawText: string;
  detectedVia: 'notification' | 'accessibility';
  timestamp: number;
  autoConfirmed?: boolean;
}

interface AutoBookPluginContract {
  getPermissionStatus(): Promise<NativePermissionStatus>;
  openPermissionSettings(options: { permission: AndroidPermissionKey }): Promise<void>;
  syncConfig(options: {
    enabled: boolean;
    mode: AutoBookSettings['mode'];
    alipay: boolean;
    wechat: boolean;
    bank: boolean;
  }): Promise<void>;
  drainPendingSignals(): Promise<{ signals: NativePaymentEvent[] }>;
  addListener(
    eventName: 'pendingSignalsAvailable' | 'appResumed',
    listenerFunc: (event: { ts: number }) => void,
  ): Promise<PluginListenerHandle>;
}

const AutoBookPlugin = registerPlugin<AutoBookPluginContract>('AutoBook');

export function isAndroidNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function fetchNativePermissions(): Promise<NativePermissionStatus | null> {
  if (!isAndroidNative()) return null;
  try {
    return await AutoBookPlugin.getPermissionStatus();
  } catch {
    return null;
  }
}

export async function openNativePermissionSettings(
  permission: AndroidPermissionKey,
): Promise<boolean> {
  if (!isAndroidNative()) return false;
  try {
    await AutoBookPlugin.openPermissionSettings({ permission });
    return true;
  } catch {
    return false;
  }
}

export async function syncNativeAutoBookConfig(
  settings: AutoBookSettings,
): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await AutoBookPlugin.syncConfig({
      enabled: settings.enabled,
      mode: settings.mode,
      alipay: settings.channels.alipay,
      wechat: settings.channels.wechat,
      bank: settings.channels.bank,
    });
  } catch {
    // 忽略非原生或旧容器调用异常
  }
}

export async function consumePendingNativeSignals(): Promise<RawPaymentSignal[]> {
  if (!isAndroidNative()) return [];
  try {
    const res = await AutoBookPlugin.drainPendingSignals();
    return (res.signals ?? []).map((item) => ({
      channel: item.channel,
      rawText: item.rawText,
      detectedVia: item.detectedVia,
      autoConfirmed: Boolean(item.autoConfirmed),
    }));
  } catch {
    return [];
  }
}

export async function subscribeNativeLifecycleAndSignals(
  onRefresh: () => void,
): Promise<() => void> {
  if (!isAndroidNative()) return () => {};
  try {
    const h1 = await AutoBookPlugin.addListener('appResumed', () => {
      onRefresh();
    });
    const h2 = await AutoBookPlugin.addListener('pendingSignalsAvailable', () => {
      onRefresh();
    });
    return () => {
      void h1.remove();
      void h2.remove();
    };
  } catch {
    return () => {};
  }
}
