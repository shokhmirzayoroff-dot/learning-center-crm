// The few texts that Client Components need without a prop from the server
// (error screens, lost connection). The language comes from <html lang>.
// Keep in step with the main dictionaries' tone.
const TEXTS = {
  uz: {
    offline: "Internet bilan aloqa yo'q. Ulanishni tekshirib, qayta bosing — yozganlaringiz saqlanib qoldi.",
    errorTitle: "Nimadir xato ketdi",
    errorText: "Sahifani ochib bo'lmadi. Qayta urinib ko'ring.",
    retry: "Qayta urinish",
    home: "Bosh sahifa",
  },
  en: {
    offline: "No internet connection. Check it and tap again — what you typed is still here.",
    errorTitle: "Something went wrong",
    errorText: "The page could not be opened. Please try again.",
    retry: "Try again",
    home: "Home",
  },
  ru: {
    offline: "Нет подключения к интернету. Проверьте связь и нажмите ещё раз — введённые данные сохранены.",
    errorTitle: "Что-то пошло не так",
    errorText: "Не удалось открыть страницу. Попробуйте ещё раз.",
    retry: "Повторить",
    home: "Главная",
  },
};

export function clientText(key) {
  const lang = typeof document === "undefined" ? "uz" : document.documentElement.lang;
  return (TEXTS[lang] ?? TEXTS.uz)[key];
}
