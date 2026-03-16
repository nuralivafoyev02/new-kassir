import { useEffect, useState } from "react";

export function useTelegram() {
  const [tg, setTg] = useState<any>(null);
  const [telegramId, setTelegramId] = useState<string>("demo_user");
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // Access Telegram WebApp SDK
    const telegramApp = (window as any).Telegram?.WebApp;
    if (telegramApp) {
      telegramApp.ready();
      telegramApp.expand(); // Expand to full height
      setTg(telegramApp);
      
      const initData = telegramApp.initDataUnsafe;
      if (initData?.user) {
        setUser(initData.user);
        setTelegramId(initData.user.id.toString());
      }
    }
  }, []);

  const hapticLight = () => {
    if (tg?.HapticFeedback) {
      tg.HapticFeedback.impactOccurred("light");
    }
  };

  const hapticSuccess = () => {
    if (tg?.HapticFeedback) {
      tg.HapticFeedback.notificationOccurred("success");
    }
  };

  const hapticError = () => {
    if (tg?.HapticFeedback) {
      tg.HapticFeedback.notificationOccurred("error");
    }
  };

  return {
    tg,
    telegramId,
    user,
    hapticLight,
    hapticSuccess,
    hapticError,
  };
}
