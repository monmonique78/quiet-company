import { createContext, useContext, useState, ReactNode } from "react";

export type Language = "en" | "ro";

type TranslationKey =
  | "reading" | "cooking" | "watching" | "listening" | "creating" | "existing"
  | "what_are_you_doing" | "for_how_long" | "enter_quietly"
  | "finding_someone" | "someone_is_here" | "time_ended"
  | "leave_note" | "meet_suggested" | "waitlist_heading"
  | "waitlist_email" | "waitlist_submit" | "waitlist_success"
  | "return_home" | "stats_active" | "stats_community" | "minutes"
  | "your_name" | "your_name_placeholder" | "companion_is" | "a_stranger"
  | "sound_off" | "sound_hum" | "sound_notes" | "sound_label"
  | "wave_button" | "wave_sent" | "wave_received"
  | "been_here_before";

const translations: Record<Language, Record<TranslationKey, string>> = {
  en: {
    reading: "reading",
    cooking: "cooking",
    watching: "watching",
    listening: "listening",
    creating: "creating",
    existing: "existing",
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
    been_here_before: "you've been here together before"
  },
  ro: {
    reading: "citit",
    cooking: "gătit",
    watching: "vizionat",
    listening: "ascultat",
    creating: "creat",
    existing: "sunt aici",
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
    been_here_before: "ați mai fost aici împreună"
  }
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");

  const t = (key: TranslationKey) => translations[language][key];

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
