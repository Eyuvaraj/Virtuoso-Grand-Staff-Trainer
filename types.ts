export type NoteName = "C" | "D" | "E" | "F" | "G" | "A" | "B";
export type Accidental = "#" | "b" | "";

export interface NoteDefinition {
  midi: number;
  name: string; // e.g. "C", "F#"
  octave: number;
  duration: string; // "q" for quarter
  staff: 1 | 2; // 1 = Treble, 2 = Bass
}

export interface GameSettings {
  keySignature: string; // "C", "G", "F", etc.
  bars: number;
  minMidi: number; // Start note (e.g., 48 for C3)
  maxMidi: number; // End note (e.g., 72 for C5)
  tempo: number;
}

export type NoteStatus = 'pending' | 'correct' | 'wrong';

export const KEYS = [
  { label: "C Major", value: "C", sharps: 0, flats: 0 },
  { label: "G Major", value: "G", sharps: 1, flats: 0 },
  { label: "D Major", value: "D", sharps: 2, flats: 0 },
  { label: "A Major", value: "A", sharps: 3, flats: 0 },
  { label: "E Major", value: "E", sharps: 4, flats: 0 },
  { label: "B Major", value: "B", sharps: 5, flats: 0 },
  { label: "F# Major", value: "F#", sharps: 6, flats: 0 },
  { label: "F Major", value: "F", sharps: 0, flats: 1 },
  { label: "Bb Major", value: "Bb", sharps: 0, flats: 2 },
  { label: "Eb Major", value: "Eb", sharps: 0, flats: 3 },
  { label: "Ab Major", value: "Ab", sharps: 0, flats: 4 },
  { label: "Db Major", value: "Db", sharps: 0, flats: 5 },
  { label: "Gb Major", value: "Gb", sharps: 0, flats: 6 },
];

export const NOTE_OPTIONS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
