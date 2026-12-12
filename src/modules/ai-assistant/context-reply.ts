import type { AppLocale } from "@/i18n/routing";
import {
  addDaysIso,
  timestampRangesOverlap,
  type TourSiteContent,
  type TourVehicle,
} from "@/modules/tours/schemas";
import type { RestaurantContent } from "@/modules/websites/schemas";
import type {
  PublicBusinessAvailabilitySnapshot,
  PublicBusyWindow,
} from "./public-availability";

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

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/×/g, "x")
    .replace(/[–—]/g, "-")
    .trim();
}

function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toValidIsoDate(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt.toISOString().slice(0, 10);
}

interface ParsedQueryWindow {
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  hasExplicitTime: boolean;
}

function extractQueryDateWindow(raw: string): ParsedQueryWindow | null {
  const q = normalizeSearchText(raw);
  const foundDates: string[] = [];

  // 1. ISO dates: YYYY-MM-DD
  for (const match of q.matchAll(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/g)) {
    const iso = toValidIsoDate(
      Number(match[1]),
      Number(match[2]),
      Number(match[3])
    );
    if (iso) foundDates.push(iso);
  }

  // 2. DD.MM.YYYY or DD/MM/YYYY
  for (const match of q.matchAll(/\b(\d{1,2})[./](\d{1,2})[./](20\d{2})\b/g)) {
    const iso = toValidIsoDate(
      Number(match[3]),
      Number(match[2]),
      Number(match[1])
    );
    if (iso) foundDates.push(iso);
  }

  // 3. Short DD.MM or DD/MM (if no full dates found)
  if (foundDates.length === 0) {
    const currentYear = new Date().getFullYear();
    for (const match of q.matchAll(/\b(\d{1,2})[./](\d{1,2})\b/g)) {
      const iso = toValidIsoDate(
        currentYear,
        Number(match[2]),
        Number(match[1])
      );
      if (iso) foundDates.push(iso);
    }
  }

  // 4. Relative words (KA / EN / RU)
  if (foundDates.length === 0) {
    const today = getTodayIsoLocal();
    if (["ზეგ", "day after tomorrow", "послезавтра"].some((w) => q.includes(w))) {
      foundDates.push(addDaysIso(today, 2));
    } else if (["ხვალ", "tomorrow", "завтра"].some((w) => q.includes(w))) {
      foundDates.push(addDaysIso(today, 1));
    } else if (["დღეს", "today", "сегодня"].some((w) => q.includes(w))) {
      foundDates.push(today);
    }
  }

  if (foundDates.length === 0) return null;

  const startDate = foundDates[0];
  const endDate =
    foundDates.length >= 2 && foundDates[1] >= startDate
      ? foundDates[1]
      : startDate;

  // Optional HH:MM times
  const foundTimes: string[] = [];
  for (const match of q.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g)) {
    const hh = String(Number(match[1])).padStart(2, "0");
    const mm = match[2];
    foundTimes.push(`${hh}:${mm}`);
  }

  if (foundTimes.length >= 2) {
    return {
      startDate,
      endDate,
      startTime: foundTimes[0],
      endTime: foundTimes[1],
      hasExplicitTime: true,
    };
  }
  if (foundTimes.length === 1) {
    return {
      startDate,
      endDate,
      startTime: foundTimes[0],
      endTime: "23:59",
      hasExplicitTime: true,
    };
  }

  return {
    startDate,
    endDate,
    startTime: "00:00",
    endTime: "23:59",
    hasExplicitTime: false,
  };
}

function matchVehiclesFromQuery(
  raw: string,
  vehicles: TourVehicle[]
): TourVehicle[] {
  const q = normalizeSearchText(raw);
  const stopTokens = new Set([
    "seats",
    "seat",
    "the",
    "and",
    "for",
    "with",
    "benz",
    "vip",
    "amg",
  ]);

  const directMatches = vehicles.filter((v) => {
    const tokens = normalizeSearchText(`${v.name} ${v.driverName}`)
      .replace(/[().,/]/g, " ")
      .split(/\s+/)
      .filter((tok) => tok.length >= 3 && !stopTokens.has(tok));
    return tokens.some((tok) => q.includes(tok));
  });

  if (directMatches.length > 0) return directMatches;

  const categoryMatches = vehicles.filter((v) => {
    if (
      v.category === "minibus" &&
      ["minibus", "მიკროავტობუს", "მარშუტკ", "микроавтобус", "bus"].some((k) =>
        q.includes(k)
      )
    ) {
      return true;
    }
    if (
      v.category === "minivan" &&
      ["minivan", "van", "მინივენ", "минивэн"].some((k) => q.includes(k))
    ) {
      return true;
    }
    if (
      v.category === "suv_4x4" &&
      ["suv", "4x4", "ჯიპ", "внедорожник", "offroad"].some((k) => q.includes(k))
    ) {
      return true;
    }
    if (
      v.category === "sedan" &&
      ["sedan", "სედან", "седан"].some((k) => q.includes(k))
    ) {
      return true;
    }
    return false;
  });

  return categoryMatches;
}

function formatBusyWindow(slot: PublicBusyWindow): string {
  if (slot.startDate === slot.endDate) {
    return `${slot.startDate} ${slot.startTime}–${slot.endTime}`;
  }
  return `${slot.startDate} ${slot.startTime} → ${slot.endDate} ${slot.endTime}`;
}

function formatQueryDateLabel(win: ParsedQueryWindow): string {
  const datePart =
    win.startDate === win.endDate
      ? win.startDate
      : `${win.startDate} → ${win.endDate}`;
  return win.hasExplicitTime
    ? `${datePart} (${win.startTime}–${win.endTime})`
    : datePart;
}

export function generateTourContextReply(
  content: TourSiteContent,
  siteLocale: AppLocale,
  rawMessage: string,
  availability?: PublicBusinessAvailabilitySnapshot | null
): { reply: string; moderated: boolean } {
  const q = normalizeSearchText(rawMessage);
  const lang = detectReplyLocale(rawMessage, siteLocale);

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

  // 1. Live Public Availability Check (Date + Vehicle / Fleet Status)
  const queryWindow = extractQueryDateWindow(rawMessage);
  const isAvailabilityIntent = [
    "თავისუფალ",
    "დაკავებულ",
    "ცარიელ",
    "ხელმისაწვდომ",
    "განრიგ",
    "რომელ რიცხვ",
    "available",
    "availability",
    "free",
    "busy",
    "occupied",
    "schedule",
    "свобод",
    "занят",
    "доступн",
    "расписан",
  ].some((k) => q.includes(k));
  const matchedVehicles = matchVehiclesFromQuery(rawMessage, activeVehicles);

  if (availability && (queryWindow || isAvailabilityIntent)) {
    const slotsByVehicleId = new Map(
      availability.vehicles.map((v) => [v.vehicleId, v.busySlots])
    );

    if (queryWindow) {
      const dateLabel = formatQueryDateLabel(queryWindow);
      const getConflicts = (vehicleId: string): PublicBusyWindow[] =>
        (slotsByVehicleId.get(vehicleId) ?? []).filter((slot) =>
          timestampRangesOverlap(
            queryWindow.startDate,
            queryWindow.startTime,
            queryWindow.endDate,
            queryWindow.endTime,
            slot.startDate,
            slot.startTime,
            slot.endDate,
            slot.endTime
          )
        );

      const availableAll = activeVehicles.filter(
        (v) => getConflicts(v.id).length === 0
      );

      // Case A: User asked about a specific vehicle on a specific date/time
      if (matchedVehicles.length > 0) {
        const lines: string[] = [];
        let anyBusy = false;

        for (const v of matchedVehicles) {
          const conflicts = getConflicts(v.id);
          if (conflicts.length > 0) {
            anyBusy = true;
            const ranges = conflicts.map(formatBusyWindow).join(", ");
            if (lang === "en") {
              lines.push(`• ${v.name} is BUSY on ${dateLabel} (${ranges}).`);
            } else if (lang === "ru") {
              lines.push(`• ${v.name} ЗАНЯТ на ${dateLabel} (${ranges}).`);
            } else {
              lines.push(
                `• ${v.name} დაკავებულია ${dateLabel}-ზე (${ranges}).`
              );
            }
          } else if (lang === "en") {
            lines.push(
              `• ${v.name} (${v.seats} seats, driver: ${v.driverName}, ${v.pricePerDay}${cur}/day) is AVAILABLE on ${dateLabel}.`
            );
          } else if (lang === "ru") {
            lines.push(
              `• ${v.name} (${v.seats} мест, водитель: ${v.driverName}, ${v.pricePerDay}${cur}/день) СВОБОДЕН на ${dateLabel}.`
            );
          } else {
            lines.push(
              `• ${v.name} (${v.seats} ადგილი, მძღოლი: ${v.driverName}, ${v.pricePerDay}${cur}/დღე) თავისუფალია ${dateLabel}-ზე.`
            );
          }
        }

        if (anyBusy) {
          const alternatives = availableAll.filter(
            (v) => !matchedVehicles.some((m) => m.id === v.id)
          );
          if (alternatives.length > 0) {
            const altText = alternatives
              .map((v) => `${v.name} (${v.seats}, ${v.pricePerDay}${cur}/d)`)
              .join(", ");
            if (lang === "en") {
              lines.push(`Available alternatives on ${dateLabel}: ${altText}.`);
            } else if (lang === "ru") {
              lines.push(`Свободные альтернативы на ${dateLabel}: ${altText}.`);
            } else {
              lines.push(
                `ამავე თარიღზე თავისუფალია: ${altText}.`
              );
            }
          } else if (lang === "en") {
            lines.push(`No other vehicles are available on ${dateLabel}.`);
          } else if (lang === "ru") {
            lines.push(`На ${dateLabel} других свободных машин нет.`);
          } else {
            lines.push(`ამ თარიღზე სხვა თავისუფალი მანქანა არ არის.`);
          }
        } else if (lang === "en") {
          lines.push("You can book directly in the Booking section on this page.");
        } else if (lang === "ru") {
          lines.push("Вы можете сразу забронировать его в разделе бронирования на сайте.");
        } else {
          lines.push("შეგიძლიათ პირდაპირ დაჯავშნოთ ამ გვერდის Booking სექციიდან.");
        }

        return { reply: lines.join("\n"), moderated: false };
      }

      // Case B: User asked about a date without naming a specific vehicle
      const busyList = activeVehicles
        .map((v) => ({ v, conflicts: getConflicts(v.id) }))
        .filter((item) => item.conflicts.length > 0);

      const parts: string[] = [];
      if (availableAll.length > 0) {
        const list = availableAll
          .map(
            (v) =>
              `• ${v.name} (${v.seats}, ${v.driverName}) — ${v.pricePerDay}${cur}`
          )
          .join("\n");
        parts.push(
          lang === "en"
            ? `Available vehicles on ${dateLabel}:\n${list}`
            : lang === "ru"
              ? `Свободные авто на ${dateLabel}:\n${list}`
              : `თავისუფალი მანქანები ${dateLabel}-ზე:\n${list}`
        );
      } else {
        parts.push(
          lang === "en"
            ? `All vehicles are currently busy on ${dateLabel}.`
            : lang === "ru"
              ? `Все автомобили сейчас заняты на ${dateLabel}.`
              : `${dateLabel}-ზე ყველა მანქანა დაკავებულია.`
        );
      }

      if (busyList.length > 0) {
        const busyText = busyList
          .map(
            ({ v, conflicts }) =>
              `• ${v.name}: ${conflicts.map(formatBusyWindow).join(", ")}`
          )
          .join("\n");
        parts.push(
          lang === "en"
            ? `Busy:\n${busyText}`
            : lang === "ru"
              ? `Заняты:\n${busyText}`
              : `დაკავებულია:\n${busyText}`
        );
      }

      return { reply: parts.join("\n\n"), moderated: false };
    }

    // Case C: Availability intent WITHOUT a specific date — show upcoming busy schedule
    const targetVehicles =
      matchedVehicles.length > 0 ? matchedVehicles : activeVehicles;
    const todayIso = getTodayIsoLocal();
    const statusLines = targetVehicles.map((v) => {
      const upcoming = (slotsByVehicleId.get(v.id) ?? []).filter(
        (slot) => slot.endDate >= todayIso
      );
      if (upcoming.length === 0) {
        return lang === "en"
          ? `• ${v.name} — fully available (no upcoming bookings)`
          : lang === "ru"
            ? `• ${v.name} — полностью свободен`
            : `• ${v.name} — სრულად თავისუფალია`;
      }
      const ranges = upcoming.slice(0, 4).map(formatBusyWindow).join(", ");
      return lang === "en"
        ? `• ${v.name} — busy: ${ranges}`
        : lang === "ru"
          ? `• ${v.name} — занят: ${ranges}`
          : `• ${v.name} — დაკავებულია: ${ranges}`;
    });

    const header =
      lang === "en"
        ? "Live fleet availability status:"
        : lang === "ru"
          ? "Текущий статус занятости автопарка:"
          : "ავტოპარკის დაკავებულობის მიმდინარე სტატუსი:";
    return { reply: `${header}\n${statusLines.join("\n")}`, moderated: false };
  }

  // 2. Specific Vehicle Info (without date/availability words)
  if (matchedVehicles.length > 0) {
    const list = matchedVehicles
      .map(
        (v) =>
          `• ${v.name} (${v.seats}, ${v.driverName}) — ${v.pricePerDay}${cur}/day, transfer ${v.pricePerTransfer}${cur}`
      )
      .join("\n");
    return { reply: list, moderated: false };
  }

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
