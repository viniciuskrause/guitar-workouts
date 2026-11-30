import { chordName, type Lang, type Localized } from "./i18n.tsx";

// Chord voicings are written out in full, in the chords-db format
// (https://github.com/tombatossals/chords-db). Generate new ones with the
// chord-generator skill (.claude/skills/chord-generator) and validate them
// with `npm run check:chords`.

/** One way to play a chord, exactly as chords-db stores it. */
export type ChordPosition = {
  /** One entry per string, low E → high E. -1 muted, 0 open, n = n-th fret counted from baseFret (1 = baseFret). */
  frets: number[];
  /** Left-hand finger per string (1 index … 4 pinky), 0 when open or muted. */
  fingers: number[];
  /** Fret shown in the first column of the diagram. 1 = first position (nut drawn). */
  baseFret: number;
  /** Relative frets held by a finger-1 barre across two or more strings. */
  barres: number[];
  /** MIDI note of every sounding string, low → high. */
  midi: number[];
};

export type CagedShape = "C" | "A" | "G" | "E" | "D";

const ORDINAL_EN = { 3: "3rd", 4: "4th", 5: "5th", 6: "6th" } as const;

/**
 * Chord symbol with its CAGED shape ("D (Forma C)" / "D (C shape)") or, for
 * inversions, its bass string ("C7+/E (baixo na 5ª corda)" / "Cmaj7/E (bass on the 5th string)").
 */
export function chordLabel(step: Pick<ChordStep, "chord" | "shape" | "bassString">, lang: Lang) {
  const chord = chordName(step.chord, lang);
  if (step.shape) return lang === "en" ? `${chord} (${step.shape} shape)` : `${chord} (Forma ${step.shape})`;
  if (!step.bassString) return chord;
  return lang === "en"
    ? `${chord} (bass on the ${ORDINAL_EN[step.bassString]} string)`
    : `${chord} (baixo na ${step.bassString}ª corda)`;
}

export type ChordStep = {
  /** Name shown in the app ("C", "B♭", "Am", "G7", "Bm7(♭5)"). */
  chord: string;
  /** chords-db suffix; omitted = "major". */
  suffix?: "major" | "minor" | "dim" | "7" | "m7b5" | "maj7" | "m7";
  /** Chord tone in the bass (inversions); omitted = the root. */
  bass?: "root" | "third" | "fifth" | "seventh";
  /** CAGED shape the voicing comes from (root-position chords of section 1). */
  shape?: CagedShape;
  /** String holding the bass note (triad and seventh-chord inversions: 4, 5 or 6). */
  bassString?: 3 | 4 | 5 | 6;
  /** Alternative fingering of the previous step (labelled under the diagram). */
  alternative?: boolean;
  instruction: Localized;
  position: ChordPosition;
};

/** One note of a scale position. */
export type ScaleNote = {
  /** String index, 0 = low E … 5 = high E (as in `ChordPosition.frets`). */
  string: number;
  /** Absolute fret (0 = open). */
  fret: number;
  /** Left-hand finger (1 index … 4 pinky); left out when the exercise has no set fingering. */
  finger?: number;
  /** Scale degree from the key's tonic ("1", "♭3", "7"…); in an exercise, the note name ("E"). */
  degree: string;
  /** Sounding pitch spelled in the key ("B♭2"), for exercises written as staff notation. */
  pitch?: string;
};

/** A scale in one position: three notes per string except one string with two, low E → high E. */
export type ScaleStep = {
  /** Tonic of the key ("C", "F♯"); the scale is major, natural minor or altered, or one of the three minor scales (arpeggios: also a diminished triad). */
  root: string;
  quality:
    | "major"
    | "minor"
    | "dim"
    | "maj7"
    | "m7"
    | "7"
    | "m7b5"
    | "altered"
    | "naturalMinor"
    | "harmonicMinor"
    | "melodicMinor"
    | "wholeTone"
    | "diminished"
    | "majorPentatonic"
    | "minorPentatonic";
  /** 1–7: the degree of the key (major or minor) the position starts on, on the 6th string. */
  position: number;
  /** Mode whose shape the position has ("Jônio" … "Lócrio"); none for the symmetric scales (whole tone, diminished). */
  mode?: Localized;
  /** The 17 notes, ascending; an exercise lists its notes in playing order. */
  notes: ScaleNote[];
  /** CAGED shape the scale is played in ("C", "Am"): pentatonic boxes, shown on the lesson icon. */
  shape?: string;
  /** Exercise that is not a position (preparatory lesson): card title, replacing "Posição n" and the mode. */
  label?: Localized;
  /** Lowest and highest fret the diagram shows, when wider than the notes (a range shared by similar scales). */
  frets?: [number, number];
  /** Degrees drawn with a ring: the notes that tell similar scales apart (the 6th and 7th of the minor scales). */
  highlight?: string[];
  /** The dots show the left-hand finger (the degree goes above the dot): arpeggio fingerings. */
  showFingers?: boolean;
  /** Notes come in pairs (1st-2nd, 3rd-4th…), drawn joined by an arc: the leaps of the exercise. */
  leaps?: boolean;
  /** Played only up or only down instead of up and back down (a position of a whole-neck run). */
  direction?: "up" | "down";
  /**
   * Whole-neck run (general review): the positions in order up the neck, each played in its
   * `direction`, then back in reverse, each in the other direction. Drawn as one diagram of the
   * whole neck (`notes` = every note of the positions once), the sounding position highlighted.
   */
  positions?: Array<Pick<ScaleStep, "position" | "mode" | "shape" | "direction" | "notes">>;
  /** Exercise heading, replacing "Play C major in position n…". */
  instruction?: Localized;
  /** Drawn as tablature / staff notation instead of fret dots (runs along the neck). */
  notation?: boolean;
  /** Major key whose signature the staff uses, when it isn't `root` (minor / diminished triads). */
  signature?: string;
  /** Consecutive notes that form one chord ("F": 3 notes), named above the notation. */
  groups?: Array<{ label: string; count: number }>;
};

/** Frequency of a scale note. */
export function scaleNoteFrequency(note: ScaleNote) {
  return midiToFrequency(OPEN_STRING_MIDI[note.string] + note.fret);
}

/** Standard tuning, low E → high E. */
export const OPEN_STRING_MIDI = [40, 45, 50, 55, 59, 64];

export function midiToFrequency(midi: number) {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Absolute fret of a string (0 = open), or null when muted. */
export function absoluteFret(position: ChordPosition, string: number) {
  const fret = position.frets[string];
  if (fret < 0) return null;
  return fret === 0 ? 0 : position.baseFret + fret - 1;
}

/** Sounding strings, low → high. */
export function soundingStrings(position: ChordPosition) {
  return position.frets.flatMap((fret, string) => (fret >= 0 ? [string] : []));
}

export function stringFrequency(position: ChordPosition, string: number) {
  const fret = absoluteFret(position, string);
  return fret === null ? null : midiToFrequency(OPEN_STRING_MIDI[string] + fret);
}

/** Strings covered by each barre (finger 1 on that relative fret), as [from, to] string indexes. */
export function barreSpans(position: ChordPosition) {
  return position.barres.map((fret) => {
    const strings = position.frets.flatMap((f, string) =>
      f === fret && position.fingers[string] === 1 ? [string] : [],
    );
    return { fret, from: Math.min(...strings), to: Math.max(...strings), strings };
  });
}

const NATURAL_PITCH_CLASS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Pitch class (0 = C) of the chord's root, read from its symbol ("B♭m7/F" → 10). */
export function rootPitchClass(chord: string) {
  const match = /^([A-G])([♭♯]?)/.exec(chord);
  if (!match) return null;
  const accidental = match[2] === "♭" ? -1 : match[2] === "♯" ? 1 : 0;
  return (NATURAL_PITCH_CLASS[match[1]] + accidental + 12) % 12;
}

/** Degree names by semitones above the root, spelled for the app's chords (triads, 7+, m7, 7, m7(♭5)). */
const DEGREE_BY_SEMITONES = ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♯5", "6", "♭7", "7"];

/** Degree of the note a string sounds in this chord ("1", "♭3", "5", "♭7"…), or null when muted. */
export function stringDegree(step: Pick<ChordStep, "chord" | "position">, string: number) {
  const fret = absoluteFret(step.position, string);
  const root = rootPitchClass(step.chord);
  if (fret === null || root === null) return null;
  return DEGREE_BY_SEMITONES[(OPEN_STRING_MIDI[string] + fret - root + 120) % 12];
}
