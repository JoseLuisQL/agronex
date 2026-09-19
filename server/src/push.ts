// server/src/push.ts
// Despacho de Notificaciones Push a Dispositivos Móviles vía Expo Push Service

export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  sound?: 'default' | null;
}

export async function sendExpoPushNotification(messages: PushMessage[]): Promise<boolean> {
  if (!messages || messages.length === 0) return true;

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });

    return response.ok;
  } catch (error) {
    console.error('Error enviando notificación Expo Push:', error);
    return false;
  }
}
