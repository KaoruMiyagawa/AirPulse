import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import {
  AndroidImportance,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';

if (Platform.OS !== 'web') {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export interface PushRegistrationOutcome {
  granted: boolean;
  token: string | null;
  note?: string;
}

export async function acquireExpoPushToken(): Promise<PushRegistrationOutcome> {
  if (Platform.OS === 'web') {
    return {
      granted: false,
      token: null,
      note: '浏览器预览模式暂不支持原生推送（请在手机 Expo Go 体验）',
    };
  }
  try {
    if (Platform.OS === 'android') {
      await setNotificationChannelAsync('price-alerts', {
        name: '航价异动提醒',
        importance: AndroidImportance.HIGH,
        vibrationPattern: [0, 180, 120, 180],
        lightColor: '#E04826',
      });
    }

    const { status: existingStatus } = await getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return { granted: false, token: null, note: '系统通知权限未开启' };
    }

    if (!Device.isDevice) {
      return {
        granted: true,
        token: 'ExponentPushToken[AirPulseSimulatorPreview]',
        note: '模拟器环境，已使用预览 Token',
      };
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

    const tokenRes = await getExpoPushTokenAsync(projectId ? { projectId } : undefined);

    return { granted: true, token: tokenRes.data };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Expo Go 推送通道未配置';
    return {
      granted: true,
      token: null,
      note: `本地通知就绪（${message.slice(0, 48)}）`,
    };
  }
}
