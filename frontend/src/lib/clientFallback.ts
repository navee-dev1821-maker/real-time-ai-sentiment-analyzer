import type {
  CSVUploadResponse,
  DashboardSummary,
  HistoryResponse,
  LiveFetchResponse,
  SentimentLabel,
  SentimentResult,
  SystemStatus,
  UserProfile,
} from "@/types/sentiment";
import { buildStructuredEntry, upsertStructuredEntry } from "@/lib/datasetCollector";

const STORAGE_KEY = "cs_b_g11_local_records_v1";
const USERS_KEY = "cs_b_g11_local_users_v1";

type EmotionName = "joy" | "anger" | "sadness" | "fear" | "surprise" | "neutral";

interface LexiconEntry {
  sentiment: "pos" | "neg";
  weight: number;
  emotion: Exclude<EmotionName, "neutral">;
}

// Comprehensive multilingual sentiment + emotion lexicon (English, Tamil/Tanglish, Telugu/Tenglish, Malayalam/Manglish)
const LEXICON: Record<string, LexiconEntry> = {
  // --- English Positive / Joy ---
  good: { sentiment: "pos", weight: 1.0, emotion: "joy" },
  great: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  excellent: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  amazing: { sentiment: "pos", weight: 1.5, emotion: "surprise" },
  awesome: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  love: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  loved: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  loving: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  happy: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  joy: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  joyful: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  fantastic: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  wonderful: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  best: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  brilliant: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  success: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  win: { sentiment: "pos", weight: 1.2, emotion: "joy" },
  excited: { sentiment: "pos", weight: 1.4, emotion: "surprise" },
  helpful: { sentiment: "pos", weight: 1.1, emotion: "joy" },
  fast: { sentiment: "pos", weight: 0.9, emotion: "joy" },
  clean: { sentiment: "pos", weight: 0.9, emotion: "joy" },
  impressive: { sentiment: "pos", weight: 1.3, emotion: "surprise" },
  positive: { sentiment: "pos", weight: 1.1, emotion: "joy" },
  enjoy: { sentiment: "pos", weight: 1.2, emotion: "joy" },
  enjoyed: { sentiment: "pos", weight: 1.2, emotion: "joy" },
  blazing: { sentiment: "pos", weight: 1.1, emotion: "surprise" },
  accurate: { sentiment: "pos", weight: 1.1, emotion: "joy" },
  smooth: { sentiment: "pos", weight: 1.0, emotion: "joy" },
  perfect: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  super: { sentiment: "pos", weight: 1.2, emotion: "joy" },
  nice: { sentiment: "pos", weight: 1.0, emotion: "joy" },
  thrilled: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  outstanding: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  proud: { sentiment: "pos", weight: 1.2, emotion: "joy" },
  grateful: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  thankful: { sentiment: "pos", weight: 1.2, emotion: "joy" },
  wow: { sentiment: "pos", weight: 1.3, emotion: "surprise" },
  incredible: { sentiment: "pos", weight: 1.4, emotion: "surprise" },
  unbelievable: { sentiment: "pos", weight: 1.2, emotion: "surprise" },
  shocking: { sentiment: "neg", weight: 1.1, emotion: "surprise" },
  surprised: { sentiment: "pos", weight: 1.1, emotion: "surprise" },
  astonished: { sentiment: "pos", weight: 1.2, emotion: "surprise" },
  worth: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  worthy: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  power: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  powerful: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  strong: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  strength: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  confident: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  confidence: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  fearless: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  unstoppable: { sentiment: "pos", weight: 1.6, emotion: "surprise" },
  brave: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  courage: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  bold: { sentiment: "pos", weight: 1.2, emotion: "joy" },
  determined: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  resilient: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  victory: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  triumph: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  champion: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  capable: { sentiment: "pos", weight: 1.2, emotion: "joy" },
  inspire: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  inspired: { sentiment: "pos", weight: 1.3, emotion: "joy" },

  // --- English Negative / Anger ---
  anger: { sentiment: "neg", weight: 1.8, emotion: "anger" },
  angry: { sentiment: "neg", weight: 1.7, emotion: "anger" },
  furious: { sentiment: "neg", weight: 1.8, emotion: "anger" },
  rage: { sentiment: "neg", weight: 1.8, emotion: "anger" },
  hate: { sentiment: "neg", weight: 1.7, emotion: "anger" },
  hated: { sentiment: "neg", weight: 1.6, emotion: "anger" },
  frustrating: { sentiment: "neg", weight: 1.5, emotion: "anger" },
  frustrated: { sentiment: "neg", weight: 1.5, emotion: "anger" },
  annoying: { sentiment: "neg", weight: 1.3, emotion: "anger" },
  annoyed: { sentiment: "neg", weight: 1.3, emotion: "anger" },
  outrage: { sentiment: "neg", weight: 1.7, emotion: "anger" },
  mad: { sentiment: "neg", weight: 1.4, emotion: "anger" },
  revenge: { sentiment: "neg", weight: 1.6, emotion: "anger" },
  betray: { sentiment: "neg", weight: 1.5, emotion: "anger" },
  betrayed: { sentiment: "neg", weight: 1.5, emotion: "anger" },
  liar: { sentiment: "neg", weight: 1.5, emotion: "anger" },
  stupid: { sentiment: "neg", weight: 1.4, emotion: "anger" },
  idiotic: { sentiment: "neg", weight: 1.5, emotion: "anger" },
  rubbish: { sentiment: "neg", weight: 1.3, emotion: "anger" },
  nonsense: { sentiment: "neg", weight: 1.2, emotion: "anger" },
  mistake: { sentiment: "neg", weight: 1.1, emotion: "anger" },
  warning: { sentiment: "neg", weight: 1.0, emotion: "anger" },

  // --- English Negative / Sadness ---
  bad: { sentiment: "neg", weight: 1.1, emotion: "sadness" },
  terrible: { sentiment: "neg", weight: 1.6, emotion: "anger" },
  awful: { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  worst: { sentiment: "neg", weight: 1.6, emotion: "anger" },
  poor: { sentiment: "neg", weight: 1.1, emotion: "sadness" },
  broken: { sentiment: "neg", weight: 1.2, emotion: "sadness" },
  fail: { sentiment: "neg", weight: 1.2, emotion: "sadness" },
  failed: { sentiment: "neg", weight: 1.3, emotion: "sadness" },
  failure: { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  sad: { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  sadness: { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  disappointed: { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  disappointing: { sentiment: "neg", weight: 1.3, emotion: "sadness" },
  heartbroken: { sentiment: "neg", weight: 1.7, emotion: "sadness" },
  lonely: { sentiment: "neg", weight: 1.3, emotion: "sadness" },
  cry: { sentiment: "neg", weight: 1.3, emotion: "sadness" },
  crying: { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  loss: { sentiment: "neg", weight: 1.1, emotion: "sadness" },
  weakness: { sentiment: "neg", weight: 1.1, emotion: "sadness" },
  pain: { sentiment: "neg", weight: 1.3, emotion: "sadness" },
  sorry: { sentiment: "neg", weight: 0.9, emotion: "sadness" },
  slow: { sentiment: "neg", weight: 0.9, emotion: "sadness" },
  bug: { sentiment: "neg", weight: 1.0, emotion: "anger" },
  bugs: { sentiment: "neg", weight: 1.1, emotion: "anger" },
  crash: { sentiment: "neg", weight: 1.3, emotion: "anger" },
  crashed: { sentiment: "neg", weight: 1.4, emotion: "anger" },
  horrible: { sentiment: "neg", weight: 1.6, emotion: "anger" },
  error: { sentiment: "neg", weight: 1.1, emotion: "anger" },
  errors: { sentiment: "neg", weight: 1.1, emotion: "anger" },
  negative: { sentiment: "neg", weight: 1.1, emotion: "sadness" },
  useless: { sentiment: "neg", weight: 1.4, emotion: "anger" },
  unresolved: { sentiment: "neg", weight: 1.1, emotion: "sadness" },
  issue: { sentiment: "neg", weight: 0.8, emotion: "sadness" },
  issues: { sentiment: "neg", weight: 0.9, emotion: "sadness" },
  problem: { sentiment: "neg", weight: 1.0, emotion: "sadness" },
  latency: { sentiment: "neg", weight: 0.8, emotion: "sadness" },

  // --- English Negative / Fear ---
  fear: { sentiment: "neg", weight: 1.6, emotion: "fear" },
  afraid: { sentiment: "neg", weight: 1.5, emotion: "fear" },
  scared: { sentiment: "neg", weight: 1.5, emotion: "fear" },
  scary: { sentiment: "neg", weight: 1.4, emotion: "fear" },
  terrified: { sentiment: "neg", weight: 1.7, emotion: "fear" },
  panic: { sentiment: "neg", weight: 1.6, emotion: "fear" },
  anxious: { sentiment: "neg", weight: 1.3, emotion: "fear" },
  worried: { sentiment: "neg", weight: 1.2, emotion: "fear" },
  danger: { sentiment: "neg", weight: 1.4, emotion: "fear" },
  threat: { sentiment: "neg", weight: 1.4, emotion: "fear" },

  // --- Spanish / French / German ---
  encanta: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  bien: { sentiment: "pos", weight: 1.1, emotion: "joy" },
  genial: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  superbe: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  wunderbar: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  malo: { sentiment: "neg", weight: 1.2, emotion: "sadness" },
  schlecht: { sentiment: "neg", weight: 1.2, emotion: "sadness" },

  // --- Tamil (Script + Tanglish) ---
  "நல்ல": { sentiment: "pos", weight: 1.2, emotion: "joy" },
  "சிறப்பு": { sentiment: "pos", weight: 1.4, emotion: "joy" },
  "அருமை": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "சந்தோஷம்": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "மகிழ்ச்சி": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "பிடிக்கும்": { sentiment: "pos", weight: 1.3, emotion: "joy" },
  "வாழ்த்துக்கள்": { sentiment: "pos", weight: 1.4, emotion: "joy" },
  "ஆச்சரியம்": { sentiment: "pos", weight: 1.3, emotion: "surprise" },
  "கோபம்": { sentiment: "neg", weight: 1.7, emotion: "anger" },
  "வெறுப்பு": { sentiment: "neg", weight: 1.6, emotion: "anger" },
  "மோசம்": { sentiment: "neg", weight: 1.5, emotion: "anger" },
  "கஷ்டம்": { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  "வருத்தம்": { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  "சோகம்": { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  "பயம்": { sentiment: "neg", weight: 1.5, emotion: "fear" },
  // Tanglish
  nalla: { sentiment: "pos", weight: 1.2, emotion: "joy" },
  arumai: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  semma: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  mass: { sentiment: "pos", weight: 1.3, emotion: "surprise" },
  sandhosham: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  santhosham: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  magizhchi: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  pudichirukku: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  vaazhthukkal: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  nandri: { sentiment: "pos", weight: 1.1, emotion: "joy" },
  nanri: { sentiment: "pos", weight: 1.1, emotion: "joy" },
  aachariyam: { sentiment: "pos", weight: 1.3, emotion: "surprise" },
  kovam: { sentiment: "neg", weight: 1.7, emotion: "anger" },
  veruppu: { sentiment: "neg", weight: 1.6, emotion: "anger" },
  mosam: { sentiment: "neg", weight: 1.5, emotion: "anger" },
  mokkai: { sentiment: "neg", weight: 1.3, emotion: "sadness" },
  kashtam: { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  varutham: { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  sogam: { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  pidikala: { sentiment: "neg", weight: 1.3, emotion: "sadness" },
  bayam: { sentiment: "neg", weight: 1.5, emotion: "fear" },

  // --- Telugu (Script + Tenglish) ---
  "మంచి": { sentiment: "pos", weight: 1.2, emotion: "joy" },
  "బాగుంది": { sentiment: "pos", weight: 1.4, emotion: "joy" },
  "సంతోషం": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "అద్భుతం": { sentiment: "pos", weight: 1.5, emotion: "surprise" },
  "నచ్చింది": { sentiment: "pos", weight: 1.4, emotion: "joy" },
  "కోపం": { sentiment: "neg", weight: 1.7, emotion: "anger" },
  "చెత్త": { sentiment: "neg", weight: 1.5, emotion: "anger" },
  "బాధ": { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  "దుఃఖం": { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  "భయం": { sentiment: "neg", weight: 1.5, emotion: "fear" },
  // Tenglish
  bagundi: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  baagundi: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  manchidi: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  nachindi: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  masth: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  keka: { sentiment: "pos", weight: 1.4, emotion: "surprise" },
  racha: { sentiment: "pos", weight: 1.3, emotion: "surprise" },
  adbhutam: { sentiment: "pos", weight: 1.5, emotion: "surprise" },
  kopam: { sentiment: "neg", weight: 1.7, emotion: "anger" },
  chetha: { sentiment: "neg", weight: 1.5, emotion: "anger" },
  badha: { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  baadha: { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  nachaledu: { sentiment: "neg", weight: 1.3, emotion: "sadness" },
  bhayam: { sentiment: "neg", weight: 1.5, emotion: "fear" },

  // --- Malayalam (Script + Manglish) ---
  "നല്ല": { sentiment: "pos", weight: 1.2, emotion: "joy" },
  "നന്നായി": { sentiment: "pos", weight: 1.3, emotion: "joy" },
  "സന്തോഷം": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "അടിപൊളി": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "ഇഷ്ടപ്പെട്ടു": { sentiment: "pos", weight: 1.4, emotion: "joy" },
  "അത്ഭുതം": { sentiment: "pos", weight: 1.4, emotion: "surprise" },
  "ദേഷ്യം": { sentiment: "neg", weight: 1.7, emotion: "anger" },
  "മോശം": { sentiment: "neg", weight: 1.5, emotion: "anger" },
  "വിഷമം": { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  "ദുഃഖം": { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  "പേടി": { sentiment: "neg", weight: 1.5, emotion: "fear" },
  // Manglish
  adipoli: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  pwoli: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  poli: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  nannayi: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  kollam: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  kidu: { sentiment: "pos", weight: 1.4, emotion: "surprise" },
  kidilan: { sentiment: "pos", weight: 1.5, emotion: "surprise" },
  ishtam: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  ishtapettu: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  deshyam: { sentiment: "neg", weight: 1.7, emotion: "anger" },
  mosham: { sentiment: "neg", weight: 1.5, emotion: "anger" },
  shokam: { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  vishamam: { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  ishtapettilla: { sentiment: "neg", weight: 1.3, emotion: "sadness" },
  pedi: { sentiment: "neg", weight: 1.5, emotion: "fear" },

  // --- Kannada (Script + Kanglish) ---
  "ಚೆನ್ನಾಗಿದೆ": { sentiment: "pos", weight: 1.4, emotion: "joy" },
  "ಒಳ್ಳೆಯದು": { sentiment: "pos", weight: 1.3, emotion: "joy" },
  "ಖುಷಿ": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "ಸಂತೋಷ": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "ಧೈರ್ಯ": { sentiment: "pos", weight: 1.4, emotion: "joy" },
  "ಶಕ್ತಿ": { sentiment: "pos", weight: 1.3, emotion: "joy" },
  "ಗೆಲುವು": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "ಅದ್ಭುತ": { sentiment: "pos", weight: 1.5, emotion: "surprise" },
  "ಆಶ್ಚರ್ಯ": { sentiment: "pos", weight: 1.4, emotion: "surprise" },
  "ಇಷ್ಟ": { sentiment: "pos", weight: 1.3, emotion: "joy" },
  "ಕೋಪ": { sentiment: "neg", weight: 1.7, emotion: "anger" },
  "ಕೆಟ್ಟದು": { sentiment: "neg", weight: 1.5, emotion: "anger" },
  "ಬೇಜಾರು": { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  "ದುಃಖ": { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  "ನೋವು": { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  "ಭಯ": { sentiment: "neg", weight: 1.5, emotion: "fear" },
  // Kanglish
  chennagide: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  channagide: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  olleyadu: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  sakkath: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  sakath: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  kushi: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  khushi: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  santhosha: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  dhairya: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  geluvu: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  adbhuta: { sentiment: "pos", weight: 1.5, emotion: "surprise" },
  ashcharya: { sentiment: "pos", weight: 1.4, emotion: "surprise" },
  ishta: { sentiment: "pos", weight: 1.3, emotion: "joy" },
  dhanyavada: { sentiment: "pos", weight: 1.1, emotion: "joy" },
  kopa: { sentiment: "neg", weight: 1.7, emotion: "anger" },
  ketta: { sentiment: "neg", weight: 1.4, emotion: "anger" },
  kettadu: { sentiment: "neg", weight: 1.5, emotion: "anger" },
  bejar: { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  bejaaru: { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  dukkha: { sentiment: "neg", weight: 1.5, emotion: "sadness" },
  novu: { sentiment: "neg", weight: 1.4, emotion: "sadness" },
  bhaya: { sentiment: "neg", weight: 1.5, emotion: "fear" },
  // Indic empowerment (Tamil / Telugu / Malayalam)
  vetri: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  thairiyam: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  dhairyam: { sentiment: "pos", weight: 1.4, emotion: "joy" },
  vijayam: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  gelupu: { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "வெற்றி": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "தைரியம்": { sentiment: "pos", weight: 1.4, emotion: "joy" },
  "విజయం": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "ధైర్యం": { sentiment: "pos", weight: 1.4, emotion: "joy" },
  "വിജയം": { sentiment: "pos", weight: 1.5, emotion: "joy" },
  "ധൈര്യം": { sentiment: "pos", weight: 1.4, emotion: "joy" },
};

const NEGATIONS = new Set([
  "not", "no", "never", "neither", "isnt", "isn't", "dont", "don't",
  "cant", "can't", "wont", "won't", "didnt", "didn't",
  "illa", "illai", "alla", "ledu", "ledhu", "kaadu", "kadhu", "beda",
  "இல்லை", "లేదు", "కాదు", "ഇല്ല", "അല്ല", "ಇಲ್ಲ", "ಬೇಡ",
]);

const INTENSIFIERS = new Set([
  "very", "extremely", "super", "really", "absolutely", "blazingly", "incredibly", "so",
  "romba", "migavum", "chala", "chaala", "valare", "ottum", "tumba", "thumba", "bahaala",
  "ரொம்ப", "மிகவும்", "చాలా", "വളരെ", "ತುಂಬಾ", "ಬಹಳ",
]);

const TANGLISH_MARKERS = new Set([
  "vanakkam", "nanri", "nandri", "romba", "nalla", "illai", "machan", "machi",
  "eppadi", "epdi", "semma", "arumai", "kovam", "sandhosham", "kashtam",
  "varutham", "sogam", "bayam", "mokkai", "vaazhthukkal", "pudichirukku",
  "pidikala", "kandippa", "enga", "inga", "anga", "poda", "podi", "thala",
]);

const TENGLISH_MARKERS = new Set([
  "namaskaram", "bagundi", "baagundi", "chala", "chaala", "manchidi", "ledu",
  "ledhu", "unnaru", "unnav", "thammudu", "kopam", "bhayam", "badha",
  "baadha", "chetha", "masth", "keka", "racha", "avunu", "kaadu", "kadhu",
  "nachindi", "nachaledu", "adbhutam", "enti",
]);

const MANGLISH_MARKERS = new Set([
  "adipoli", "pwoli", "poli", "valare", "nannayi", "machane", "chetta",
  "cheta", "chechi", "deshyam", "vishamam", "pedi", "kidu", "kidilan",
  "shokam", "ishtam", "ishtapettu", "ishtapettilla", "sherikum", "sheri",
  "engane", "entha", "mone", "kollam",
]);

const KANGLISH_MARKERS = new Set([
  "namaskara", "chennagide", "channagide", "tumba", "thumba", "olleyadu",
  "sakkath", "sakath", "kushi", "khushi", "santhosha", "kopa", "bhaya",
  "bejar", "bejaaru", "dukkha", "novu", "kettadu", "ketta", "adbhuta",
  "ashcharya", "dhanyavada", "beda", "houdu", "yenu", "hege", "hegiddira",
  "maga", "guru", "ishta",
]);

function detectLanguageClient(text: string): string {
  // Unicode script range detection first (exact & fast)
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta"; // Tamil script
  if (/[\u0C00-\u0C7F]/.test(text)) return "te"; // Telugu script
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn"; // Kannada script
  if (/[\u0D00-\u0D7F]/.test(text)) return "ml"; // Malayalam script
  if (/[\u0900-\u097F]/.test(text)) return "hi"; // Devanagari (Hindi)
  if (/[\u0600-\u06FF]/.test(text)) return "ar"; // Arabic
  if (/[\u4E00-\u9FFF]/.test(text)) return "zh"; // Chinese

  const words = (text.toLowerCase().match(/[a-z']+/g) || []);
  let taHits = 0;
  let teHits = 0;
  let mlHits = 0;
  let knHits = 0;
  for (const w of words) {
    if (TANGLISH_MARKERS.has(w)) taHits++;
    if (TENGLISH_MARKERS.has(w)) teHits++;
    if (MANGLISH_MARKERS.has(w)) mlHits++;
    if (KANGLISH_MARKERS.has(w)) knHits++;
  }
  const maxHits = Math.max(taHits, teHits, mlHits, knHits);
  if (maxHits > 0) {
    if (knHits === maxHits) return "kn";
    if (taHits === maxHits) return "ta";
    if (teHits === maxHits) return "te";
    if (mlHits === maxHits) return "ml";
  }

  const lower = text.toLowerCase();
  if (/\b(el|la|los|las|que|encanta|muy|bien|hola)\b/.test(lower)) return "es";
  if (/\b(le|la|les|est|très|bonjour|merci)\b/.test(lower)) return "fr";
  if (/\b(der|die|das|und|ist|sehr|gut)\b/.test(lower)) return "de";
  return "en";
}

const EMOJI_LEXICON: Array<{ pattern: RegExp; sentiment: "pos" | "neg"; weight: number; emotion: Exclude<EmotionName, "neutral"> }> = [
  { pattern: /[😀😃😄😁😆😅😂🤣😊😇🙂😍🥰😘🤩🥳👍👏🙌💯✨🔥❤️💖🎉💪👑🌟⚡🚀]/gu, sentiment: "pos", weight: 1.5, emotion: "joy" },
  { pattern: /[😮😲🤯😱😳]/gu, sentiment: "pos", weight: 0.9, emotion: "surprise" },
  { pattern: /[😡🤬😠😤💢👎🖕]/gu, sentiment: "neg", weight: 1.6, emotion: "anger" },
  { pattern: /[😢😭😞😔😟😕🙁☹️💔😩😫]/gu, sentiment: "neg", weight: 1.4, emotion: "sadness" },
  { pattern: /[😨😰😱🥶]/gu, sentiment: "neg", weight: 1.4, emotion: "fear" },
];

const STEM_RULES: Array<{ stem: string; entry: LexiconEntry }> = [
  // English stems
  { stem: "amaz", entry: { sentiment: "pos", weight: 1.4, emotion: "surprise" } },
  { stem: "wonder", entry: { sentiment: "pos", weight: 1.3, emotion: "joy" } },
  { stem: "fantast", entry: { sentiment: "pos", weight: 1.5, emotion: "joy" } },
  { stem: "brillian", entry: { sentiment: "pos", weight: 1.4, emotion: "joy" } },
  { stem: "excellen", entry: { sentiment: "pos", weight: 1.5, emotion: "joy" } },
  { stem: "happ", entry: { sentiment: "pos", weight: 1.3, emotion: "joy" } },
  { stem: "delight", entry: { sentiment: "pos", weight: 1.4, emotion: "joy" } },
  { stem: "thank", entry: { sentiment: "pos", weight: 1.1, emotion: "joy" } },
  { stem: "gratef", entry: { sentiment: "pos", weight: 1.3, emotion: "joy" } },
  { stem: "angr", entry: { sentiment: "neg", weight: 1.7, emotion: "anger" } },
  { stem: "furi", entry: { sentiment: "neg", weight: 1.8, emotion: "anger" } },
  { stem: "frustrat", entry: { sentiment: "neg", weight: 1.5, emotion: "anger" } },
  { stem: "annoy", entry: { sentiment: "neg", weight: 1.3, emotion: "anger" } },
  { stem: "irritat", entry: { sentiment: "neg", weight: 1.4, emotion: "anger" } },
  { stem: "disappoint", entry: { sentiment: "neg", weight: 1.4, emotion: "sadness" } },
  { stem: "heartbreak", entry: { sentiment: "neg", weight: 1.6, emotion: "sadness" } },
  { stem: "depress", entry: { sentiment: "neg", weight: 1.6, emotion: "sadness" } },
  { stem: "horribl", entry: { sentiment: "neg", weight: 1.6, emotion: "anger" } },
  { stem: "terribl", entry: { sentiment: "neg", weight: 1.6, emotion: "anger" } },
  { stem: "awfu", entry: { sentiment: "neg", weight: 1.5, emotion: "sadness" } },
  { stem: "terrifi", entry: { sentiment: "neg", weight: 1.6, emotion: "fear" } },
  { stem: "fright", entry: { sentiment: "neg", weight: 1.5, emotion: "fear" } },
  { stem: "scari", entry: { sentiment: "neg", weight: 1.4, emotion: "fear" } },
  { stem: "worri", entry: { sentiment: "neg", weight: 1.2, emotion: "fear" } },
  // Tamil / Tanglish stems
  { stem: "nallaruk", entry: { sentiment: "pos", weight: 1.4, emotion: "joy" } },
  { stem: "sandhosh", entry: { sentiment: "pos", weight: 1.5, emotion: "joy" } },
  { stem: "santhosh", entry: { sentiment: "pos", weight: 1.5, emotion: "joy" } },
  { stem: "pudich", entry: { sentiment: "pos", weight: 1.3, emotion: "joy" } },
  { stem: "pidich", entry: { sentiment: "pos", weight: 1.3, emotion: "joy" } },
  { stem: "pidikala", entry: { sentiment: "neg", weight: 1.4, emotion: "sadness" } },
  { stem: "pudikala", entry: { sentiment: "neg", weight: 1.4, emotion: "sadness" } },
  { stem: "kovam", entry: { sentiment: "neg", weight: 1.7, emotion: "anger" } },
  { stem: "kasht", entry: { sentiment: "neg", weight: 1.4, emotion: "sadness" } },
  { stem: "varuth", entry: { sentiment: "neg", weight: 1.4, emotion: "sadness" } },
  { stem: "bayam", entry: { sentiment: "neg", weight: 1.5, emotion: "fear" } },
  // Telugu / Tenglish stems
  { stem: "bagund", entry: { sentiment: "pos", weight: 1.4, emotion: "joy" } },
  { stem: "baagund", entry: { sentiment: "pos", weight: 1.4, emotion: "joy" } },
  { stem: "nachind", entry: { sentiment: "pos", weight: 1.4, emotion: "joy" } },
  { stem: "nachaled", entry: { sentiment: "neg", weight: 1.4, emotion: "sadness" } },
  { stem: "kopam", entry: { sentiment: "neg", weight: 1.7, emotion: "anger" } },
  { stem: "kopang", entry: { sentiment: "neg", weight: 1.7, emotion: "anger" } },
  { stem: "baadh", entry: { sentiment: "neg", weight: 1.5, emotion: "sadness" } },
  { stem: "bhayam", entry: { sentiment: "neg", weight: 1.5, emotion: "fear" } },
  // Malayalam / Manglish stems
  { stem: "adipol", entry: { sentiment: "pos", weight: 1.5, emotion: "joy" } },
  { stem: "nannay", entry: { sentiment: "pos", weight: 1.3, emotion: "joy" } },
  { stem: "ishtapet", entry: { sentiment: "pos", weight: 1.3, emotion: "joy" } },
  { stem: "deshy", entry: { sentiment: "neg", weight: 1.7, emotion: "anger" } },
  { stem: "visham", entry: { sentiment: "neg", weight: 1.5, emotion: "sadness" } },
  { stem: "pediy", entry: { sentiment: "neg", weight: 1.5, emotion: "fear" } },
  // Kannada / Kanglish stems
  { stem: "chennag", entry: { sentiment: "pos", weight: 1.4, emotion: "joy" } },
  { stem: "channag", entry: { sentiment: "pos", weight: 1.4, emotion: "joy" } },
  { stem: "sakkat", entry: { sentiment: "pos", weight: 1.5, emotion: "joy" } },
  { stem: "kushiy", entry: { sentiment: "pos", weight: 1.5, emotion: "joy" } },
  { stem: "kopag", entry: { sentiment: "neg", weight: 1.7, emotion: "anger" } },
  { stem: "bejar", entry: { sentiment: "neg", weight: 1.4, emotion: "sadness" } },
  { stem: "bhayav", entry: { sentiment: "neg", weight: 1.5, emotion: "fear" } },
];

const PHRASE_RULES: Array<{ pattern: RegExp; sentiment: "pos" | "neg"; weight: number; emotion: Exclude<EmotionName, "neutral"> }> = [
  { pattern: /\b(don't back down|do not back down|never back down|won't back down)\b/i, sentiment: "pos", weight: 1.9, emotion: "joy" },
  { pattern: /\b(know my power|my power|know my worth|my worth|know who i am|don't need to prove|nothing to prove)\b/i, sentiment: "pos", weight: 1.7, emotion: "joy" },
  { pattern: /\b(not bad|nalla irukku|baga undi|chennagi ide|nannayi und)\b/i, sentiment: "pos", weight: 1.3, emotion: "joy" },
  { pattern: /\b(nalla illa|nalla illai|baga ledu|baaga ledhu|chennagi illa|ishtam illa|pidikala|nachaledu)\b/i, sentiment: "neg", weight: 1.5, emotion: "sadness" },
  { pattern: /\b(don't like|do not like|hate it|fed up|sick of|pissed off)\b/i, sentiment: "neg", weight: 1.6, emotion: "anger" },
  { pattern: /\b(can't wait|so excited|blown away|mind blowing)\b/i, sentiment: "pos", weight: 1.5, emotion: "surprise" },
  { pattern: /\b(scared to|afraid of|terrified of|worried about)\b/i, sentiment: "neg", weight: 1.5, emotion: "fear" },
];

function lookupToken(word: string): LexiconEntry | undefined {
  if (LEXICON[word]) return LEXICON[word];
  if (word.length >= 4) {
    for (const rule of STEM_RULES) {
      if (word.startsWith(rule.stem)) return rule.entry;
    }
  }
  return undefined;
}

export function analyzeTextClientSide(
  text: string,
  source = "client_fallback",
  opts?: { author?: string | null; url?: string | null; isDemo?: boolean }
): SentimentResult {
  const cleaned = text.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim() || text.trim();
  // Unicode-aware tokenization keeping combining marks (\p{M}) for Tamil/Telugu/Malayalam/Kannada
  const tokens = cleaned.toLowerCase().match(/[\p{L}\p{M}\p{N}']+/gu) || [];

  let posScore = 0;
  let negScore = 0;
  const emotionWeights: Record<EmotionName, number> = {
    joy: 0,
    anger: 0,
    sadness: 0,
    fear: 0,
    surprise: 0,
    neutral: 0.35,
  };

  // 1. Multi-word phrase rules
  for (const rule of PHRASE_RULES) {
    if (rule.pattern.test(cleaned)) {
      if (rule.sentiment === "pos") posScore += rule.weight;
      else negScore += rule.weight;
      emotionWeights[rule.emotion] += rule.weight;
    }
  }

  // 2. Emoji & emoticon scoring
  for (const em of EMOJI_LEXICON) {
    const matches = text.match(em.pattern);
    if (matches && matches.length > 0) {
      const bonus = em.weight * Math.min(2.5, matches.length);
      if (em.sentiment === "pos") posScore += bonus;
      else negScore += bonus;
      emotionWeights[em.emotion] += bonus;
    }
  }
  if (/[:;]-?\)/g.test(text)) {
    posScore += 1.0;
    emotionWeights.joy += 1.0;
  }
  if (/[:;]-?\(/g.test(text)) {
    negScore += 1.0;
    emotionWeights.sadness += 1.0;
  }

  // 3. Token + stem + negation + intensifier scoring
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    const entry = lookupToken(word);
    if (!entry) continue;

    const prev = i > 0 ? tokens[i - 1] : "";
    const prev2 = i > 1 ? tokens[i - 2] : "";
    const negated = NEGATIONS.has(prev) || NEGATIONS.has(prev2);
    const boosted = INTENSIFIERS.has(prev) ? 1.45 : 1.0;
    const score = entry.weight * boosted;

    if (entry.sentiment === "pos") {
      if (negated) {
        negScore += score * 1.1;
        emotionWeights.sadness += score * 0.9;
      } else {
        posScore += score;
        emotionWeights[entry.emotion] += score;
      }
    } else {
      if (negated) {
        if (entry.emotion === "anger") {
          negScore += score * 0.5;
          emotionWeights.anger += score * 0.5;
        } else {
          posScore += score * 0.65;
          emotionWeights.joy += score * 0.4;
        }
      } else {
        negScore += score;
        emotionWeights[entry.emotion] += score;
      }
    }
  }

  // 4. Punctuation & uppercase shouting emphasis
  const exclCount = (text.match(/!/g) || []).length;
  const questCount = (text.match(/\?/g) || []).length;
  const capsWords = (text.match(/\b[A-Z]{3,}\b/g) || []).length;

  if (exclCount > 0) {
    const mult = 1 + Math.min(0.35, exclCount * 0.12);
    if (negScore > posScore) {
      negScore *= mult;
      emotionWeights.anger += 0.25 * Math.min(2, exclCount);
    } else if (posScore > negScore) {
      posScore *= mult;
      emotionWeights.joy += 0.2 * Math.min(2, exclCount);
    } else {
      // Unfamiliar excited/emphatic sentence
      emotionWeights.surprise += 0.55;
      posScore += 0.45;
    }
  }
  if (capsWords > 0) {
    if (negScore > posScore) {
      negScore += capsWords * 0.25;
      emotionWeights.anger += capsWords * 0.3;
    } else if (posScore > negScore) {
      posScore += capsWords * 0.25;
      emotionWeights.joy += capsWords * 0.25;
    } else {
      posScore += capsWords * 0.15;
      emotionWeights.surprise += capsWords * 0.2;
    }
  }
  if (questCount > 0 && posScore === 0 && negScore === 0) {
    emotionWeights.surprise += 0.3;
  }

  // 5. Dynamic probability distribution (always sums to 100%)
  const tokenBaseline = Math.max(0.8, Math.min(2.2, tokens.length * 0.12));
  const rawPos = Math.max(0.15, posScore);
  const rawNeg = Math.max(0.15, negScore);
  const rawNeu = posScore > 0.7 || negScore > 0.7
    ? Math.max(0.25, tokenBaseline * 0.35)
    : Math.max(1.2, tokenBaseline);

  const totalRaw = rawPos + rawNeg + rawNeu;
  const posPct = Math.round((rawPos / totalRaw) * 10000) / 100;
  const negPct = Math.round((rawNeg / totalRaw) * 10000) / 100;
  const neuPct = Math.max(0, Math.round((100 - posPct - negPct) * 100) / 100);

  const sentiment_scores: Record<string, number> = {
    Positive: posPct,
    Negative: negPct,
    Neutral: neuPct,
  };

  let predicted_sentiment: SentimentLabel = "Neutral";
  if (posPct >= negPct && posPct >= neuPct) predicted_sentiment = "Positive";
  else if (negPct > posPct && negPct >= neuPct) predicted_sentiment = "Negative";

  const confidence_score = sentiment_scores[predicted_sentiment];

  // Normalize emotion scores into percentages summing to 100%
  if (predicted_sentiment !== "Neutral") {
    emotionWeights.neutral = Math.min(emotionWeights.neutral, 0.2);
  }
  const totalEmo = Object.values(emotionWeights).reduce((a, b) => a + b, 0) || 1;
  const emotion_scores: Record<string, number> = {};
  let topEmotion: EmotionName = "neutral";
  let maxEmoVal = -1;

  for (const [emo, val] of Object.entries(emotionWeights) as Array<[EmotionName, number]>) {
    if (val <= 0) continue;
    const pct = Math.round((val / totalEmo) * 10000) / 100;
    emotion_scores[emo] = pct;
    if (val > maxEmoVal) {
      maxEmoVal = val;
      topEmotion = emo;
    }
  }

  const nowIso = new Date().toISOString();
  const record: SentimentResult = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    original_text: text,
    cleaned_text: cleaned,
    predicted_sentiment,
    confidence_score,
    emotion: topEmotion,
    emotion_scores,
    sentiment_scores,
    detected_language: detectLanguageClient(cleaned),
    source,
    source_author: opts?.author ?? null,
    source_url: opts?.url ?? null,
    is_demo: opts?.isDemo ?? false,
    collected_at: nowIso,
    analysis_timestamp: nowIso,
  };

  saveLocalRecord(record);
  upsertStructuredEntry(buildStructuredEntry(record, false));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("cs_b_g11_local_sentiment", { detail: record }));
  }
  return record;
}

function getLocalRecords(): SentimentResult[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as SentimentResult[];
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveLocalRecord(record: SentimentResult) {
  if (typeof window === "undefined") return;
  try {
    const existing = getLocalRecords();
    const updated = [record, ...existing].slice(0, 300);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
}

export function getLocalSummary(): DashboardSummary {
  const records = getLocalRecords();
  const total = records.length;
  const pos = records.filter((r) => r.predicted_sentiment === "Positive").length;
  const neg = records.filter((r) => r.predicted_sentiment === "Negative").length;
  const neu = records.filter((r) => r.predicted_sentiment === "Neutral").length;
  const avgConf = total
    ? Math.round((records.reduce((s, r) => s + r.confidence_score, 0) / total) * 100) / 100
    : 0;

  const emotion_distribution: Record<string, number> = {};
  const language_distribution: Record<string, number> = {};
  const source_distribution: Record<string, number> = {};

  for (const r of records) {
    emotion_distribution[r.emotion] = (emotion_distribution[r.emotion] || 0) + 1;
    language_distribution[r.detected_language] =
      (language_distribution[r.detected_language] || 0) + 1;
    source_distribution[r.source] = (source_distribution[r.source] || 0) + 1;
  }

  return {
    total_analyzed: total,
    positive_count: pos,
    negative_count: neg,
    neutral_count: neu,
    positive_percentage: total ? Math.round((pos / total) * 1000) / 10 : 0,
    negative_percentage: total ? Math.round((neg / total) * 1000) / 10 : 0,
    neutral_percentage: total ? Math.round((neu / total) * 1000) / 10 : 0,
    average_confidence: avgConf,
    emotion_distribution,
    language_distribution,
    source_distribution,
    recent_records: records.slice(0, 15),
  };
}

export function getLocalHistory(params: {
  page?: number;
  page_size?: number;
  sentiment?: string;
  source?: string;
  language?: string;
  search?: string;
}): HistoryResponse {
  let items = getLocalRecords();
  if (params.sentiment && params.sentiment !== "All") {
    items = items.filter((r) => r.predicted_sentiment === params.sentiment);
  }
  if (params.source && params.source !== "All") {
    items = items.filter((r) => r.source === params.source);
  }
  if (params.language && params.language !== "All") {
    items = items.filter((r) => r.detected_language === params.language);
  }
  if (params.search) {
    const q = params.search.toLowerCase();
    items = items.filter((r) => r.original_text.toLowerCase().includes(q));
  }
  const page = params.page || 1;
  const pageSize = params.page_size || 15;
  const start = (page - 1) * pageSize;
  return {
    total: items.length,
    page,
    page_size: pageSize,
    items: items.slice(start, start + pageSize),
  };
}

export function deleteLocalRecord(id: number) {
  if (typeof window === "undefined") return;
  const remaining = getLocalRecords().filter((r) => r.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
}

export async function analyzeCSVClientSide(
  file: File,
  textColumn = "text"
): Promise<CSVUploadResponse> {
  const raw = await file.text();
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error("CSV file must contain a header row and at least one data row.");
  }

  const parseRow = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = parseRow(lines[0]);
  let colIdx = headers.findIndex((h) => h.toLowerCase() === textColumn.toLowerCase());
  if (colIdx === -1) colIdx = 0;
  const authorIdx = headers.findIndex((h) => ["author", "user"].includes(h.toLowerCase()));

  const results: SentimentResult[] = [];
  const summary: Record<string, number> = { Positive: 0, Negative: 0, Neutral: 0 };
  let failed = 0;

  for (const line of lines.slice(1, 251)) {
    const cols = parseRow(line);
    const textVal = (cols[colIdx] || "").trim();
    if (!textVal) {
      failed++;
      continue;
    }
    const res = analyzeTextClientSide(textVal, "csv_upload_client", {
      author: authorIdx >= 0 ? cols[authorIdx] || null : null,
    });
    summary[res.predicted_sentiment]++;
    results.push(res);
  }

  return {
    filename: file.name,
    total_rows: lines.length - 1,
    processed_rows: results.length,
    failed_rows: failed,
    summary,
    results,
  };
}

export async function fetchLiveClientSide(
  sourceType: "rss" | "hackernews" | "youtube" | "reddit" | "x" | "demo",
  queryOrUrl: string,
  limit = 10
): Promise<LiveFetchResponse> {
  const nowIso = new Date().toISOString();

  if (sourceType === "hackernews") {
    const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(
      queryOrUrl
    )}&tags=story&hitsPerPage=${limit}`;
    const resp = await fetch(url);
    if (resp.ok) {
      const data = await resp.json();
      const hits = (data.hits || []) as Array<{
        title?: string;
        author?: string;
        url?: string;
        objectID?: string;
      }>;
      const results = hits
        .filter((h) => (h.title || "").trim().length > 0)
        .slice(0, limit)
        .map((h) =>
          analyzeTextClientSide(h.title!.trim(), "live_hackernews", {
            author: h.author || "hn_user",
            url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
            isDemo: false,
          })
        );
      return {
        source_type: "hackernews",
        is_demo: false,
        status_message: `LIVE PUBLIC API (Hacker News): Fetched ${results.length} stories directly in browser.`,
        fetched_count: results.length,
        collected_at: nowIso,
        results,
      };
    }
  }

  const demoSamples = [
    "The new open-source AI release dramatically improved inference speed and developer productivity.",
    "Customers reported intermittent latency spikes during peak traffic hours today.",
    "Quarterly engineering review scheduled for Friday morning with infrastructure team.",
    "I love how clean and responsive the new real-time analytics dashboard feels!",
  ];

  const results = demoSamples.slice(0, limit).map((txt, idx) =>
    analyzeTextClientSide(txt, `demo_${sourceType}`, {
      author: `demo_user_${idx + 1}`,
      isDemo: true,
    })
  );

  return {
    source_type: sourceType,
    is_demo: true,
    status_message: `DEMO DATA (FastAPI backend offline on static GitHub Pages; ${sourceType.toUpperCase()} requires backend API).`,
    fetched_count: results.length,
    collected_at: nowIso,
    results,
  };
}

export function getLocalSystemStatus(): SystemStatus {
  return {
    project_code: "CS-B-G11",
    environment: "static_github_pages_fallback",
    database: {
      type: "browser_localstorage",
      connected: true,
    },
    ai_engine: {
      transformer_enabled: false,
      models_loaded: false,
      sentiment_model: "multilingual-lexicon-emotion-nlp (en/ta/te/ml/kn)",
      emotion_model: "weighted-emotion-classifier",
      mode: "client_side_browser_fallback",
      load_error: "FastAPI backend not connected; running in-browser multilingual NLP fallback.",
    },
    websocket_clients: 1,
    live_sources: {
      hackernews: { configured: true, mode: "public_cors_api" },
      rss: { configured: false, mode: "requires_fastapi_backend" },
      youtube: { configured: false, mode: "requires_fastapi_backend" },
      reddit: { configured: false, mode: "requires_fastapi_backend" },
      x: { configured: false, mode: "requires_fastapi_backend" },
    },
  };
}

export function localAuth(
  mode: "register" | "login",
  email: string,
  fullName = "Analyst"
): { access_token: string; user: UserProfile } {
  const usersRaw = typeof window !== "undefined" ? localStorage.getItem(USERS_KEY) : null;
  const users: Record<string, UserProfile> = usersRaw ? JSON.parse(usersRaw) : {};
  const key = email.toLowerCase();

  let user = users[key];
  if (mode === "register" || !user) {
    user = {
      id: Date.now(),
      full_name: fullName || email.split("@")[0],
      email: key,
      role: "analyst",
      is_active: true,
      created_at: new Date().toISOString(),
    };
    users[key] = user;
    if (typeof window !== "undefined") {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
  }

  return {
    access_token: `local-demo-token-${btoa(key)}`,
    user,
  };
}
