import { translations } from "./translations.js?v=9";

const selectors = [
  'nav a[href="#about"] .nav-label', 'nav a[href="#projects"] .nav-label', 'nav a[href="#contact"] .nav-label',
  '.hero .label', '.hero .intro', '.hero .button .button-label', '#about h2 .heading-text',
  '.timeline li:nth-child(1) h3', '.timeline li:nth-child(1) .role-desc', '.award',
  '.timeline li:nth-child(2) h3', '.timeline li:nth-child(2) .role-desc',
  '.timeline li:nth-child(3) h3', '.timeline li:nth-child(3) .role-desc',
  '.timeline li:nth-child(4) h3', '.timeline li:nth-child(4) .role-desc',
  '#education h2 .heading-text', '#education h3', '#projects h2 .heading-text',
  '#project-pandlish .project-desc', '.project-cta-text', '#contact h2 .heading-text',
  '#project-habicat .project-desc', '#education .company',
  '#project-montune .project-desc',
  '.project-status',
  '#project-offiscan .project-desc',
  '#project-mactranslator .project-desc',
  '#project-mochipaws .project-desc',
  '#project-mochibrawl .project-desc',
  '#project-mochiforge .project-desc',
  '#project-pokofish .project-desc',
  '#project-pocketchess .project-desc',
  '[data-group-label="apps"]',
  '[data-group-label="games"]',
];
const nodes = selectors.map((selector) => document.querySelector(selector));
const english = nodes.map((node) => node?.textContent.trim() ?? "");
const language = document.querySelector("#language");
const panel = language.querySelector(".locale-panel");
const summary = language.querySelector("summary");
const activeFlag = summary.querySelector(".locale-flag");
const activeName = summary.querySelector(".locale-current");
const choices = new Map();
const RTL_LANGS = new Set(["ar", "fa", "he", "ps", "ur"]);
let currentSelection;
const monthNodes = [...document.querySelectorAll("time")];

const languages = {
  "en": [
    "English",
    "gb",
    "Language",
    "English"
  ],
  "vi": [
    "Tiếng Việt",
    "vn",
    "Ngôn ngữ",
    "Vietnamese"
  ],
  "zh-Hans": [
    "简体中文",
    "cn",
    "语言",
    "Chinese (Simplified)"
  ],
  "zh-Hant": [
    "繁體中文",
    "tw",
    "語言",
    "Chinese (Traditional)"
  ],
  "ja": [
    "日本語",
    "jp",
    "言語",
    "Japanese"
  ],
  "ko": [
    "한국어",
    "kr",
    "언어",
    "Korean"
  ],
  "de": [
    "Deutsch",
    "de",
    "Sprache",
    "German"
  ],
  "fr": [
    "Français",
    "fr",
    "Langue",
    "French"
  ],
  "es": [
    "Español",
    "es",
    "Idioma",
    "Spanish"
  ],
  "pt": [
    "Português",
    "br",
    "Idioma",
    "Portuguese"
  ],
  "hi": [
    "हिन्दी",
    "in",
    "भाषा",
    "Hindi"
  ],
  "id": [
    "Bahasa Indonesia",
    "id",
    "Bahasa",
    "Indonesian"
  ],
  "ar": [
    "العربية",
    "sa",
    "اللغة",
    "Arabic"
  ],
  "ru": [
    "Русский",
    "ru",
    "Язык",
    "Russian"
  ],
  "it": [
    "Italiano",
    "it",
    "Lingua",
    "Italian"
  ],
  "th": [
    "ไทย",
    "th",
    "ภาษา",
    "Thai"
  ],
  "tr": [
    "Türkçe",
    "tr",
    "Dil",
    "Turkish"
  ],
  "nl": [
    "Nederlands",
    "nl",
    "Taal",
    "Dutch"
  ],
  "sv": [
    "Svenska",
    "se",
    "Språk",
    "Swedish"
  ],
  "pl": [
    "Polski",
    "pl",
    "Język",
    "Polish"
  ],
  "ms": [
    "Bahasa Melayu",
    "my",
    "Bahasa",
    "Malay"
  ],
  "uk": [
    "Українська",
    "ua",
    "Мова",
    "Ukrainian"
  ],
  "ro": [
    "Română",
    "ro",
    "Limbă",
    "Romanian"
  ],
  "bn": [
    "বাংলা",
    "bd",
    "ভাষা",
    "Bangla"
  ],
  "fil": [
    "Filipino",
    "ph",
    "Wika",
    "Filipino"
  ],
  "he": [
    "עברית",
    "il",
    "שפה",
    "Hebrew"
  ],
  "no": [
    "Norsk bokmål",
    "no",
    "Språk",
    "Norwegian"
  ],
  "da": [
    "Dansk",
    "dk",
    "Sprog",
    "Danish"
  ],
  "fi": [
    "Suomi",
    "fi",
    "Kieli",
    "Finnish"
  ],
  "cs": [
    "Čeština",
    "cz",
    "Jazyk",
    "Czech"
  ],
  "el": [
    "Ελληνικά",
    "gr",
    "Γλώσσα",
    "Greek"
  ],
  "af": [
    "Afrikaans",
    "za",
    "Taal",
    "Afrikaans"
  ],
  "sq": [
    "Shqip",
    "al",
    "Gjuha",
    "Albanian"
  ],
  "am": [
    "አማርኛ",
    "et",
    "ቋንቋ",
    "Amharic"
  ],
  "hy": [
    "Հայերեն",
    "am",
    "Լեզու",
    "Armenian"
  ],
  "as": [
    "অসমীয়া",
    "in",
    "ভাষা",
    "Assamese"
  ],
  "az": [
    "Azərbaycan",
    "az",
    "Dil",
    "Azerbaijani"
  ],
  "eu": [
    "Euskara",
    "es-pv",
    "Hizkuntza",
    "Basque"
  ],
  "be": [
    "Беларуская",
    "by",
    "Мова",
    "Belarusian"
  ],
  "bs": [
    "Bosanski",
    "ba",
    "Jezik",
    "Bosnian"
  ],
  "bg": [
    "Български",
    "bg",
    "Език",
    "Bulgarian"
  ],
  "my": [
    "မြန်မာ",
    "mm",
    "ဘာသာစကား",
    "Burmese"
  ],
  "ca": [
    "Català",
    "es-ct",
    "Idioma",
    "Catalan"
  ],
  "hr": [
    "Hrvatski",
    "hr",
    "Jezik",
    "Croatian"
  ],
  "et": [
    "Eesti",
    "ee",
    "Keel",
    "Estonian"
  ],
  "gl": [
    "Galego",
    "es-ga",
    "Idioma",
    "Galician"
  ],
  "ka": [
    "ქართული",
    "ge",
    "ენა",
    "Georgian"
  ],
  "gu": [
    "ગુજરાતી",
    "in",
    "ભાષા",
    "Gujarati"
  ],
  "ha": [
    "Hausa",
    "ng",
    "Harshe",
    "Hausa"
  ],
  "hu": [
    "Magyar",
    "hu",
    "Nyelv",
    "Hungarian"
  ],
  "is": [
    "Íslenska",
    "is",
    "Tungumál",
    "Icelandic"
  ],
  "ig": [
    "Igbo",
    "ng",
    "Asụsụ",
    "Igbo"
  ],
  "ga": [
    "Gaeilge",
    "ie",
    "Teanga",
    "Irish"
  ],
  "jv": [
    "Basa Jawa",
    "id",
    "Basa",
    "Javanese"
  ],
  "kn": [
    "ಕನ್ನಡ",
    "in",
    "ಭಾಷೆ",
    "Kannada"
  ],
  "kk": [
    "Қазақ тілі",
    "kz",
    "Тіл",
    "Kazakh"
  ],
  "km": [
    "ខ្មែរ",
    "kh",
    "ភាសា",
    "Khmer"
  ],
  "ku": [
    "Kurdî",
    "iq",
    "Ziman",
    "Kurdish"
  ],
  "ky": [
    "Кыргызча",
    "kg",
    "Тил",
    "Kyrgyz"
  ],
  "lo": [
    "ລາວ",
    "la",
    "ພາສາ",
    "Lao"
  ],
  "lv": [
    "Latviešu",
    "lv",
    "Valoda",
    "Latvian"
  ],
  "lt": [
    "Lietuvių",
    "lt",
    "Kalba",
    "Lithuanian"
  ],
  "lb": [
    "Lëtzebuergesch",
    "lu",
    "Sprooch",
    "Luxembourgish"
  ],
  "mk": [
    "Македонски",
    "mk",
    "Јазик",
    "Macedonian"
  ],
  "mg": [
    "Malagasy",
    "mg",
    "Fiteny",
    "Malagasy"
  ],
  "ml": [
    "മലയാളം",
    "in",
    "ഭാഷ",
    "Malayalam"
  ],
  "mt": [
    "Malti",
    "mt",
    "Lingwa",
    "Maltese"
  ],
  "mi": [
    "Te Reo Māori",
    "nz",
    "Reo",
    "Maori"
  ],
  "mr": [
    "मराठी",
    "in",
    "भाषा",
    "Marathi"
  ],
  "mn": [
    "Монгол",
    "mn",
    "Хэл",
    "Mongolian"
  ],
  "ne": [
    "नेपाली",
    "np",
    "भाषा",
    "Nepali"
  ],
  "or": [
    "ଓଡ଼ିଆ",
    "in",
    "ଭାଷା",
    "Odia"
  ],
  "ps": [
    "پښتو",
    "af",
    "ژبه",
    "Pashto"
  ],
  "fa": [
    "فارسی",
    "ir",
    "زبان",
    "Persian"
  ],
  "pa": [
    "ਪੰਜਾਬੀ",
    "in",
    "ਭਾਸ਼ਾ",
    "Punjabi"
  ],
  "rm": [
    "Rumantsch",
    "ch",
    "Lingua",
    "Romansh"
  ],
  "sr": [
    "Српски",
    "rs",
    "Језик",
    "Serbian"
  ],
  "si": [
    "සිංහල",
    "lk",
    "භාෂාව",
    "Sinhala"
  ],
  "sk": [
    "Slovenčina",
    "sk",
    "Jazyk",
    "Slovak"
  ],
  "sl": [
    "Slovenščina",
    "si",
    "Jezik",
    "Slovenian"
  ],
  "so": [
    "Soomaali",
    "so",
    "Luqadda",
    "Somali"
  ],
  "su": [
    "Basa Sunda",
    "id",
    "Basa",
    "Sundanese"
  ],
  "sw": [
    "Kiswahili",
    "ke",
    "Lugha",
    "Swahili"
  ],
  "gsw": [
    "Schwiizerdütsch",
    "ch",
    "Sprach",
    "Swiss German"
  ],
  "ta": [
    "தமிழ்",
    "in",
    "மொழி",
    "Tamil"
  ],
  "te": [
    "తెలుగు",
    "in",
    "భాష",
    "Telugu"
  ],
  "ur": [
    "اردو",
    "pk",
    "زبان",
    "Urdu"
  ],
  "uz": [
    "Oʻzbek",
    "uz",
    "Til",
    "Uzbek"
  ],
  "cy": [
    "Cymraeg",
    "gb-wls",
    "Iaith",
    "Welsh"
  ],
  "yo": [
    "Yorùbá",
    "ng",
    "Èdè",
    "Yoruba"
  ],
  "zu": [
    "isiZulu",
    "za",
    "Ulimi",
    "Zulu"
  ]
};

// Build searchable 91-language dropdown panel
const searchWrap = document.createElement("div");
searchWrap.className = "locale-search-wrap";
const searchInput = document.createElement("input");
searchInput.type = "search";
searchInput.className = "locale-search";
searchInput.placeholder = "Search 91 languages…";
searchInput.autocomplete = "off";
searchInput.spellcheck = false;
searchWrap.append(searchInput);

const listEl = document.createElement("div");
listEl.className = "locale-list";
panel.replaceChildren(searchWrap, listEl);

const items = [];
for (const [code, [name, flag, , englishName]] of Object.entries(languages)) {
  const button = document.createElement("button");
  button.type = "button";
  button.lang = code;
  const icon = document.createElement("img");
  icon.className = "locale-flag";
  icon.src = `./flags/${flag}.svg`;
  icon.alt = "";
  icon.loading = "lazy";
  icon.decoding = "async";
  const label = document.createElement("span");
  label.textContent = name;
  button.append(icon, label);
  button.addEventListener("click", () => {
    applySelection(code);
    saveSelection(code);
    language.open = false;
    summary.focus();
  });
  listEl.append(button);
  choices.set(code, button);
  items.push({
    button,
    haystack: `${name} ${englishName} ${code}`.toLowerCase(),
  });
}

searchInput.addEventListener("input", () => {
  const q = searchInput.value.trim().toLowerCase();
  for (const item of items) {
    item.button.hidden = q !== "" && !item.haystack.includes(q);
  }
});

language.addEventListener("toggle", () => {
  if (language.open) {
    searchInput.value = "";
    for (const item of items) item.button.hidden = false;
    requestAnimationFrame(() => searchInput.focus());
  }
});

document.addEventListener("pointerdown", (event) => {
  if (!language.contains(event.target)) language.open = false;
});
language.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && language.open) {
    language.open = false;
    summary.focus();
  }
});

function supportedLanguage(tag) {
  if (!tag) return undefined;
  const norm = tag.toLowerCase();
  if (Object.hasOwn(languages, tag)) return tag;
  const [base, region] = norm.split("-");
  if (base === "zh") return /hant|^(tw|hk|mo)$/.test(region ?? "") ? "zh-Hant" : "zh-Hans";
  if (base === "nb" || base === "nn") return "no";
  if (base === "tl") return "fil";
  if (base === "iw") return "he";
  if (base === "in") return "id";
  return Object.hasOwn(languages, base) ? base : undefined;
}

function formatDateSafe(code, dateTime) {
  const date = new Date(dateTime + "-01T00:00:00Z");
  try {
    const localeTag = code === "no" ? "nb" : code;
    return new Intl.DateTimeFormat(localeTag, {
      month: "short", year: "numeric", calendar: "gregory", timeZone: "UTC",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en", {
      month: "short", year: "numeric", calendar: "gregory", timeZone: "UTC",
    }).format(date);
  }
}

function applyLanguage(code) {
  const words = translations[code]?.split("|") ?? english;
  nodes.forEach((node, index) => {
    if (node) node.textContent = words[index] ?? english[index];
  });
  document.documentElement.lang = code;
  document.documentElement.dir = RTL_LANGS.has(code) ? "rtl" : "ltr";
  document.querySelector("#main-navigation")?.setAttribute("aria-label", `${words[1]} · ${words[0]} · ${words[2]}`);

  const visitWebsite = words[20] || "Visit website";
  for (const link of document.querySelectorAll(".project-link")) {
    const cta = link.querySelector(".project-cta-text");
    if (cta) cta.textContent = visitWebsite;
    const title = link.querySelector("h3")?.textContent ?? "";
    link.setAttribute("aria-label", `${title} · ${visitWebsite}`);
  }

  for (const card of document.querySelectorAll(".project--store")) {
    const title = card.querySelector("h3")?.textContent ?? "";
    const domainLink = card.querySelector(".project-domain--link");
    if (domainLink) {
      domainLink.setAttribute("aria-label", `${title} · ${visitWebsite}`);
    }
    for (const storeLink of card.querySelectorAll(".project-cta--store")) {
      const storeName = storeLink.dataset.store ?? storeLink.textContent.trim();
      storeLink.setAttribute("aria-label", `${title} · ${storeName}`);
    }
  }

  document.querySelector(".hero-app-pill--more")?.setAttribute("aria-label", `${words[1]} · 10`);

  const railLabels = [
    ["top", "JZeno"],
    ["projects", words[1]],
    ["about", words[0]],
    ["education", words[16]],
    ["contact", words[2]],
  ];
  for (const [id, label] of railLabels) {
    const dot = document.querySelector(`.chapter-rail a[href="#${id}"]`);
    if (dot) {
      dot.setAttribute("aria-label", label);
      dot.dataset.label = label;
    }
  }

  for (const node of monthNodes) {
    node.textContent = formatDateSafe(code, node.dateTime);
  }
}

function storedLanguage() {
  try {
    return localStorage.getItem("portfolio-language");
  } catch {
    return null;
  }
}

function resolveSelection(value) {
  return value === "auto" ? value : supportedLanguage(value ?? "");
}

function applySelection(selection) {
  const code = selection === "auto"
    ? navigator.languages.map(supportedLanguage).find(Boolean) ?? "en"
    : selection;
  currentSelection = selection;
  const [name, flag, title] = languages[code] ?? languages.en;
  activeFlag.src = `./flags/${flag}.svg`;
  activeName.textContent = name;
  activeName.lang = code;
  summary.setAttribute("aria-label", `${title}: ${name}`);
  panel.setAttribute("aria-label", title);
  searchInput.setAttribute("aria-label", title);
  searchInput.placeholder = `${title} (91)…`;
  for (const [choice, button] of choices) {
    button.setAttribute("aria-pressed", String(choice === code));
  }
  applyLanguage(code);
}

const requested = new URLSearchParams(location.search).get("lang");
applySelection(resolveSelection(requested) ?? resolveSelection(storedLanguage()) ?? "auto");

function saveSelection(selection) {
  const url = new URL(location.href);
  url.searchParams.set("lang", selection);
  history.replaceState(null, "", url);
  try {
    localStorage.setItem("portfolio-language", selection);
  } catch {
    // URL query preserves selection when storage is unavailable.
  }
}

window.addEventListener("languagechange", () => {
  if (currentSelection === "auto") applySelection("auto");
});
