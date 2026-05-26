import { createContext, useContext, useState, ReactNode } from "react";

export type Language = "en" | "ro";

type TranslationKey =
  | "reading" | "cooking" | "watching" | "listening" | "creating" | "existing"
  | "gaming" | "drawing" | "writing" | "puzzles" | "meditating" | "resting"
  | "binge_watching" | "self_care" | "sleeping" | "cant_sleep"
  | "what_are_you_doing" | "for_how_long" | "enter_quietly"
  | "finding_someone" | "someone_is_here" | "time_ended"
  | "leave_note" | "meet_suggested" | "waitlist_heading"
  | "waitlist_email" | "waitlist_submit" | "waitlist_success"
  | "return_home" | "stats_active" | "stats_community" | "minutes" | "hours" | "no_timer"
  | "your_name" | "your_name_placeholder" | "companion_is" | "a_stranger"
  | "sound_off" | "sound_hum" | "sound_notes" | "sound_label"
  | "wave_button" | "wave_sent" | "wave_received"
  | "been_here_before"
  | "welcome_text"
  | "you_were_here" | "it_mattered"
  | "were_glad_back"
  | "room_quiet_now" | "room_quiet_body" | "try_again"
  | "pre_session_invitation"
  | "people_here_suffix" | "people_are" | "right_now"
  | "leave_email_hint"
  | "mood_question"
  | "morning_message"
  | "someone_left_note"
  | "resume_sound"
  | "close_quietly"
  | "good_night_title"
  | "good_night_body"
  | "good_night_tap"
  | "cant_sleep_waiting"
  | "cant_sleep_companion"
  | "stay_as_long"
  | "morning_note";

const translations: Record<Language, Record<TranslationKey, string>> = {
  en: {
    reading: "reading",
    cooking: "cooking",
    watching: "watching",
    listening: "listening",
    creating: "creating",
    existing: "existing",
    gaming: "gaming",
    drawing: "drawing",
    writing: "writing",
    puzzles: "puzzles",
    meditating: "meditating",
    resting: "resting",
    binge_watching: "binge watching",
    self_care: "self care",
    sleeping: "sleeping",
    cant_sleep: "can't sleep",
    what_are_you_doing: "What are you doing right now?",
    for_how_long: "For how long?",
    enter_quietly: "Enter quietly",
    finding_someone: "Finding someone doing the same...",
    someone_is_here: "Someone is here with you.",
    time_ended: "Your time together has ended.",
    leave_note: "Leave a quiet note (optional, max 100 characters)",
    meet_suggested: "You've shared quiet time together before. Maybe meet for coffee?",
    waitlist_heading: "Be the first to know when we launch.",
    waitlist_email: "Email address",
    waitlist_submit: "Join waitlist",
    waitlist_success: "Added softly to the waitlist.",
    return_home: "Return to the quiet room",
    stats_active: "people currently sharing silence",
    stats_community: "total quiet moments shared",
    minutes: "minutes",
    hours: "hours",
    no_timer: "no timer",
    your_name: "What should we call you?",
    your_name_placeholder: "A first name, or nothing at all",
    companion_is: "You're with",
    a_stranger: "a quiet stranger",
    sound_label: "sounds",
    sound_off: "silence",
    sound_hum: "hum",
    sound_notes: "notes",
    wave_button: "send a wave",
    wave_sent: "wave sent",
    wave_received: "your companion sent a wave",
    been_here_before: "you've been here together before",
    welcome_text: "This is a quiet place. You don't have to talk, perform, or explain yourself. Just show up — and do what you were already doing. Someone somewhere is reading, cooking, existing — just like you. You don't have to be alone in it.",
    you_were_here: "You were here. It mattered.",
    it_mattered: "It mattered.",
    were_glad_back: "We're glad you're back.",
    room_quiet_now: "The room is quiet right now.",
    room_quiet_body: "But this place exists because people like you needed it. Try again in a little while — someone will show up.",
    try_again: "Try again",
    pre_session_invitation: "At the end, you can leave a thought for the person you'll be with. They'll find it next time they come back.",
    people_here_suffix: "people are here right now",
    people_are: "people are",
    right_now: "right now",
    leave_email_hint: "Want to know when something new arrives? Leave your email — nothing else, ever.",
    mood_question: "How are you right now?",
    morning_message: "Someone was here with you last night. Good morning.",
    someone_left_note: "Someone left something for you from your last session.",
    resume_sound: "tap to resume sound",
    close_quietly: "Close quietly",
    good_night_title: "Sleep well.",
    good_night_body: "Someone will be here with you.",
    good_night_tap: "tap to continue",
    cant_sleep_waiting: "Looking for someone else who can't sleep...",
    cant_sleep_companion: "Someone else is awake too.",
    stay_as_long: "stay as long as you need",
    morning_note: "Someone left something for you from last night.",
  },
  ro: {
    reading: "citit",
    cooking: "gătit",
    watching: "vizionat",
    listening: "ascultat",
    creating: "creat",
    existing: "sunt aici",
    gaming: "gaming",
    drawing: "desenat",
    writing: "scris",
    puzzles: "puzzle",
    meditating: "meditând",
    resting: "odihnit",
    binge_watching: "seriale",
    self_care: "grijă de sine",
    sleeping: "dormind",
    cant_sleep: "nu pot dormi",
    what_are_you_doing: "Ce faci acum?",
    for_how_long: "Cât timp?",
    enter_quietly: "Intră în liniște",
    finding_someone: "Caut pe cineva care face același lucru...",
    someone_is_here: "Cineva este aici cu tine.",
    time_ended: "Timpul petrecut împreună s-a încheiat.",
    leave_note: "Lasă un mesaj (opțional, max 100 caractere)",
    meet_suggested: "Ați mai stat în liniște împreună. Poate o cafea?",
    waitlist_heading: "Fii primul care știe când lansăm.",
    waitlist_email: "Adresă de email",
    waitlist_submit: "Alătură-te listei",
    waitlist_success: "Adăugat cu grijă pe listă.",
    return_home: "Întoarce-te în camera liniștită",
    stats_active: "oameni care împart liniștea acum",
    stats_community: "momente de liniște împărtășite total",
    minutes: "minute",
    hours: "ore",
    no_timer: "fără limită",
    your_name: "Cum să te numim?",
    your_name_placeholder: "Un prenume, sau nimic",
    companion_is: "Ești cu",
    a_stranger: "un străin liniștit",
    sound_label: "sunete",
    sound_off: "liniște",
    sound_hum: "zumzet",
    sound_notes: "note",
    wave_button: "trimite un semn",
    wave_sent: "semn trimis",
    wave_received: "companionul tău a trimis un semn",
    been_here_before: "ați mai fost aici împreună",
    welcome_text: "Acesta este un loc liniștit. Nu trebuie să vorbești, să te explici sau să performezi. Doar apari — și faci ce făceai deja. Undeva, cineva citește, gătește, există — exact ca tine. Nu trebuie să fii singur în asta.",
    you_were_here: "Ai fost here. A contat.",
    it_mattered: "A contat.",
    were_glad_back: "Ne bucurăm că ești înapoi.",
    room_quiet_now: "Camera e liniștită acum.",
    room_quiet_body: "Dar acest loc există pentru că oameni ca tine au avut nevoie de el. Încearcă din nou peste puțin — cineva va apărea.",
    try_again: "Încearcă din nou",
    pre_session_invitation: "La final, poți lăsa un gând pentru persoana cu care vei fi. Îl vor găsi data viitoare când revin.",
    people_here_suffix: "persoane sunt aici acum",
    people_are: "persoane",
    right_now: "acum",
    leave_email_hint: "Vrei să știi când apare ceva nou? Lasă emailul — nimic altceva, niciodată.",
    mood_question: "Cum ești acum?",
    morning_message: "Cineva a fost cu tine în noaptea trecută. Bună dimineața.",
    someone_left_note: "Cineva a lăsat ceva pentru tine din ultima sesiune.",
    resume_sound: "atinge pentru a relua sunetul",
    close_quietly: "Închide liniștit",
    good_night_title: "Noapte bună.",
    good_night_body: "Cineva va fi cu tine.",
    good_night_tap: "atinge pentru a continua",
    cant_sleep_waiting: "Caut pe altcineva care nu poate dormi...",
    cant_sleep_companion: "Cineva altcineva este treaz.",
    stay_as_long: "rămâi cât ai nevoie",
    morning_note: "Cineva a lăsat ceva pentru tine din noaptea trecută.",
  }
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    return (localStorage.getItem('qc_language') as Language) || "en";
  });

  const handleSetLanguage = (lang: Language) => {
    localStorage.setItem('qc_language', lang);
    setLanguage(lang);
  };

  const t = (key: TranslationKey) => translations[language][key];

  return (
    <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
