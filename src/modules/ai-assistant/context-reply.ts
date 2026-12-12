import type { AppLocale } from "@/i18n/routing";
import type { TourSiteContent } from "@/modules/tours/schemas";
import type { RestaurantContent } from "@/modules/websites/schemas";

const DEFAULT_BLOCKED_WORDS = [
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "idiot",
  "stupid",
  "бля",
  "сука",
  "хуй",
  "пизд",
  "идиот",
  "дебил",
  "იდიოტ",
  "დებილ",
];

function detectReplyLocale(message: string, fallback: AppLocale): AppLocale {
  if (/[ა-ჰ]/.test(message)) return "ka";
  if (/[а-яё]/i.test(message)) return "ru";
  if (/[a-z]/i.test(message)) return "en";
  return fallback;
}

export function generateContextReply(
  content: RestaurantContent,
  siteLocale: AppLocale,
  rawMessage: string
): { reply: string; moderated: boolean } {
  const q = rawMessage.trim().toLowerCase();
  const lang = detectReplyLocale(q, siteLocale);

  if (DEFAULT_BLOCKED_WORDS.some((word) => q.includes(word))) {
    const warn =
      lang === "en"
        ? "Please keep the conversation polite."
        : lang === "ru"
          ? "Пожалуйста, соблюдайте вежливый тон."
          : "გთხოვთ დაიცვათ ზრდილობიანი ტონი.";
    return { reply: warn, moderated: true };
  }

  const { shared } = content;
  const copy = content.languages[lang] ?? content.languages.ka;
  const phones = shared.phones.join(", ");
  const mapsUrl = `https://www.google.com/maps?q=${shared.coordinates.lat},${shared.coordinates.lng}`;

  const isGreeting = [
    "hi",
    "hello",
    "hey",
    "გამარჯობა",
    "სალამი",
    "привет",
    "здравствуйте",
  ].some((w) => q === w || q.startsWith(`${w} `));
  if (isGreeting) {
    if (lang === "en") {
      return {
        reply: `Hello! Welcome to ${copy.name}. Ask me about our menu, prices, hours, address, or booking.`,
        moderated: false,
      };
    }
    if (lang === "ru") {
      return {
        reply: `Здравствуйте! Добро пожаловать в ${copy.name}. Спросите о меню, ценах, часах работы, адресе или бронировании.`,
        moderated: false,
      };
    }
    return {
      reply: `გამარჯობა! კეთილი იყოს თქვენი მობრძანება ${copy.name}-ში. მკითხეთ მენიუზე, ფასებზე, სამუშაო საათებზე, მისამართზე ან დაჯავშნაზე.`,
      moderated: false,
    };
  }

  if (
    [
      "მისამართ",
      "სად",
      "ლოკაცია",
      "რუკა",
      "address",
      "where",
      "location",
      "map",
      "адрес",
      "где",
      "карт",
    ].some((w) => q.includes(w))
  ) {
    const reply =
      lang === "en"
        ? `Address: ${copy.address}\nMap: ${mapsUrl}`
        : lang === "ru"
          ? `Адрес: ${copy.address}\nКарта: ${mapsUrl}`
          : `მისამართი: ${copy.address}\nრუკა: ${mapsUrl}`;
    return { reply, moderated: false };
  }

  if (
    [
      "საათ",
      "როდის",
      "ღია",
      "hour",
      "open",
      "time",
      "час",
      "время",
      "открыт",
    ].some((w) => q.includes(w))
  ) {
    const reply =
      lang === "en"
        ? `Working hours: ${copy.hours}`
        : lang === "ru"
          ? `Часы работы: ${copy.hours}`
          : `სამუშაო საათები: ${copy.hours}`;
    return { reply, moderated: false };
  }

  if (
    [
      "ნომერ",
      "ტელეფონ",
      "დარეკ",
      "phone",
      "call",
      "contact",
      "номер",
      "телефон",
      "контакт",
    ].some((w) => q.includes(w))
  ) {
    const reply =
      lang === "en"
        ? `You can call us at: ${phones}`
        : lang === "ru"
          ? `Наши телефоны: ${phones}`
          : `დაგვიკავშირდით ნომრებზე: ${phones}`;
    return { reply, moderated: false };
  }

  if (
    [
      "ჯავშ",
      "მაგიდა",
      "დაჯავშ",
      "book",
      "reserv",
      "table",
      "брон",
      "стол",
    ].some((w) => q.includes(w))
  ) {
    const reply =
      lang === "en"
        ? `To reserve a table, fill out the Booking form on this page or call ${phones}.`
        : lang === "ru"
          ? `Чтобы забронировать столик, заполните форму бронирования на странице или позвоните: ${phones}.`
          : `მაგიდის დასაჯავშნად შეავსეთ ჯავშნის ფორმა ამავე გვერდზე ან დაგვირეკეთ: ${phones}.`;
    return { reply, moderated: false };
  }

  if (
    [
      "ზონ",
      "სივრც",
      "დარბაზ",
      "კუპე",
      "ვერანდ",
      "zone",
      "space",
      "hall",
      "veranda",
      "зон",
      "зал",
      "купе",
      "веранд",
    ].some((w) => q.includes(w))
  ) {
    const spaces = copy.spaces.filter((s) => s.key !== "exterior");
    const list = spaces
      .map((s) => `• ${s.title} — ${s.description}`)
      .join("\n");
    const reply =
      lang === "en"
        ? `Available spaces:\n${list}`
        : lang === "ru"
          ? `Доступные залы:\n${list}`
          : `ჩვენი სივრცეები:\n${list}`;
    return { reply, moderated: false };
  }

  const words = q
    .replace(/[?!.,„“"«»()]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const genericWords = new Set([
    "კერძები",
    "კერძი",
    "გაქვთ",
    "არის",
    "მენიუ",
    "ფასები",
    "menu",
    "dishes",
    "dish",
    "have",
    "what",
    "show",
    "prices",
    "price",
    "блюда",
    "меню",
    "есть",
    "цены",
  ]);
  const specificWords = words.filter((w) => !genericWords.has(w));

  if (specificWords.length > 0) {
    const matches = copy.menu.filter((item) => {
      const hay =
        `${item.name} ${item.description} ${item.tags.join(" ")}`.toLowerCase();
      return specificWords.some((w) => {
        const stem = w.length >= 6 ? w.slice(0, 6) : w;
        return hay.includes(w) || hay.includes(stem);
      });
    });

    if (matches.length > 0) {
      return {
        reply: matches
          .slice(0, 6)
          .map(
            (m) => `• ${m.name} — ${Number(m.price).toFixed(2)} ${shared.currency}`
          )
          .join("\n"),
        moderated: false,
      };
    }
  }

  if (
    ["მენიუ", "menu", "меню", "კერძ", "dish", "блюд", "ფას", "price", "цен"].some(
      (w) => q.includes(w)
    )
  ) {
    const highlights = copy.menu.filter((m) => m.highlight).slice(0, 5);
    const list = (highlights.length ? highlights : copy.menu.slice(0, 5))
      .map(
        (m) => `• ${m.name} — ${Number(m.price).toFixed(2)} ${shared.currency}`
      )
      .join("\n");
    const reply =
      lang === "en"
        ? `Popular items from our menu:\n${list}`
        : lang === "ru"
          ? `Популярные позиции меню:\n${list}`
          : `მენიუს პოპულარული კერძები:\n${list}`;
    return { reply, moderated: false };
  }

  const fallback =
    lang === "en"
      ? `I can help with ${copy.name}'s menu, prices, hours (${copy.hours}), address, or booking.`
      : lang === "ru"
        ? `Я могу подсказать по меню ${copy.name}, ценам, часам работы (${copy.hours}), адресу или бронированию.`
        : `შემიძლია გიპასუხოთ ${copy.name}-ს მენიუზე, ფასებზე, საათებზე (${copy.hours}), მისამართსა და დაჯავშნაზე.`;

  return { reply: fallback, moderated: false };
}

export function generateTourContextReply(
  content: TourSiteContent,
  siteLocale: AppLocale,
  rawMessage: string
): { reply: string; moderated: boolean } {
  const q = rawMessage.trim().toLowerCase();
  const lang = detectReplyLocale(q, siteLocale);

  if (DEFAULT_BLOCKED_WORDS.some((word) => q.includes(word))) {
    const warn =
      lang === "en"
        ? "Please keep the conversation polite."
        : lang === "ru"
          ? "Пожалуйста, соблюдайте вежливый тон."
          : "გთხოვთ დაიცვათ ზრდილობიანი ტონი.";
    return { reply: warn, moderated: true };
  }

  const copy = content.languages[lang] ?? content.languages.ka;
  const activeVehicles = content.vehicles.filter((v) => v.active);
  const activeTours = content.tours.filter((t) => t.active);
  const cur = content.shared.currency;
  const phones = content.shared.phones.join(", ");

  if (
    ["car", "van", "sprinter", "bus", "vehicle", "driver", "seat", "მანქან", "მძღოლ", "ადგილი", "მიკროავტობუს", "машин", "водител", "авто", "мест"].some((k) =>
      q.includes(k)
    )
  ) {
    const list = activeVehicles
      .map(
        (v) =>
          `• ${v.name} (${v.seats} seats, ${v.driverName}) — ${v.pricePerDay}${cur}/day`
      )
      .join("\n");
    const intro =
      lang === "en"
        ? "Our fleet with private drivers:"
        : lang === "ru"
          ? "Наш автопарк с водителями:"
          : "ჩვენი ავტოპარკი მძღოლებით:";
    return { reply: `${intro}\n${list}`, moderated: false };
  }

  if (
    ["tour", "price", "kazbegi", "kakheti", "svaneti", "martvili", "trip", "ტურ", "ფას", "ყაზბეგ", "კახეთ", "სვანეთ", "მარტვილ", "тур", "цен", "казбег", "кахет"].some((k) =>
      q.includes(k)
    )
  ) {
    const list = activeTours
      .map(
        (t) =>
          `• ${t.title[lang] || t.title.ka} (${t.durationDays}d) — ${t.pricePerVehicle}${cur}`
      )
      .join("\n");
    const intro =
      lang === "en"
        ? "Available guided tours (car & driver included):"
        : lang === "ru"
          ? "Доступные туры (авто и водитель включены):"
          : "ხელმისაწვდომი ტურები (მანქანით და მძღოლით):";
    return { reply: `${intro}\n${list}`, moderated: false };
  }

  if (
    ["book", "reserv", "contact", "phone", "whatsapp", "ჯავშ", "დაჯავშ", "ტელეფონ", "კონტაქტ", "брон", "контакт", "телефон"].some((k) =>
      q.includes(k)
    )
  ) {
    if (lang === "en") {
      return {
        reply: `You can book either Car + Driver Only or a Guided Tour directly in the Booking section on this page with live vehicle availability. Contact: ${phones}.`,
        moderated: false,
      };
    }
    if (lang === "ru") {
      return {
        reply: `Вы можете забронировать только авто с водителем или готовый тур в разделе бронирования на сайте (с проверкой свободных машин). Телефон: ${phones}.`,
        moderated: false,
      };
    }
    return {
      reply: `შეგიძლიათ დაჯავშნოთ როგორც მხოლოდ მანქანა მძღოლით, ისე სრული ტური პირდაპირ ამ გვერდის დაჯავშნის სექციიდან (თავისუფალი მანქანების რეალურ დროში შემოწმებით). კონტაქტი: ${phones}.`,
      moderated: false,
    };
  }

  if (lang === "en") {
    return {
      reply: `Welcome to ${copy.brandShort}! We have ${activeVehicles.length} vehicles with drivers and ${activeTours.length} guided tours. Ask me about our fleet, tour prices, or how to book.`,
      moderated: false,
    };
  }
  if (lang === "ru") {
    return {
      reply: `Добро пожаловать в ${copy.brandShort}! У нас ${activeVehicles.length} авто с водителями и ${activeTours.length} туров. Спросите о машинах, ценах на туры или бронировании.`,
      moderated: false,
    };
  }
  return {
    reply: `გამარჯობა! კეთილი იყოს თქვენი მობრძანება ${copy.brandShort}-ში. გვყავს ${activeVehicles.length} მანქანა მძღოლით და ${activeTours.length} ტური. მკითხეთ მანქანებზე, ტურებზე, ფასებზე ან დაჯავშნაზე.`,
    moderated: false,
  };
}
