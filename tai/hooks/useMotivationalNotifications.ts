
import { useEffect } from 'react';

const NOTIFICATION_INTERVAL = 3 * 60 * 60 * 1000; // 3 hours

const MOTIVATIONAL_MESSAGES = {
  en: [
    "🔥 Keep going, you’re improving every minute!",
    "👏 Amazing job today! Don’t stop now!",
    "💪 Believe in yourself, you can do it!",
    "✨ Every small step brings big success!",
  ],
  ar: [
    "🔥 استمر، أنت تتحسن كل دقيقة!",
    "👏 عمل رائع اليوم! لا تتوقف الآن!",
    "💪 ثق بنفسك، يمكنك فعلها!",
    "✨ كل خطوة صغيرة تحقق نجاحًا كبيرًا!",
  ]
};

const getRandomMessage = () => {
  const lang = navigator.language.startsWith('ar') ? 'ar' : 'en';
  const messages = MOTIVATIONAL_MESSAGES[lang];
  return messages[Math.floor(Math.random() * messages.length)];
};

export function useMotivationalNotifications() {
  useEffect(() => {
    let intervalId: number;

    const showNotification = () => {
      if (Notification.permission === 'granted') {
        new Notification('TAI', {
          body: getRandomMessage(),
          icon: '/vite.svg',
        });
      }
    };

    const setupNotifications = () => {
      if (!('Notification' in window)) {
        console.log("This browser does not support desktop notification");
        return;
      }

      if (Notification.permission === 'granted') {
        intervalId = window.setInterval(showNotification, NOTIFICATION_INTERVAL);
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            intervalId = window.setInterval(showNotification, NOTIFICATION_INTERVAL);
          }
        });
      }
    };

    setupNotifications();

    return () => {
      clearInterval(intervalId);
    };
  }, []);
}