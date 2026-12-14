/** Chord-sheet helpers (cifras): pure, no I/O. */
const SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_TO_SHARP: Record<string, string> = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#", Cb: "B", Fb: "E", "E#": "F", "B#": "C" };
const CHORD = /^([A-G][#b]?)([^/\s]*)(?:\/([A-G][#b]?))?$/;

const shiftNote = (note: string, n: number) => {
  const i = SHARP.indexOf(FLAT_TO_SHARP[note] ?? note);
  if (i < 0) return note;
  return SHARP[(((i + n) % 12) + 12) % 12] ?? note;
};

export function isChord(token: string): boolean {
  const m = CHORD.exec(token);
  return !!m && /^(m|maj|min|dim|aug|sus|add|M|º|°|\+|-|\(|[0-9])*.*$/.test(m[2] ?? "") && (m[2] ?? "").length <= 10;
}

export function transposeChord(chord: string, n: number): string {
  const m = CHORD.exec(chord);
  if (!m) return chord;
  const [, root = "", quality = "", bass] = m;
  return shiftNote(root, n) + quality + (bass ? "/" + shiftNote(bass, n) : "");
}

/** A line is a chord line when every token is a chord. */
export function isChordLine(line: string): boolean {
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every(isChord);
}

/** Transposes chord lines only, keeping each chord at its column so it stays above the right syllable. */
export function transposeSheet(text: string, n: number): string {
  if (!n) return text;
  return text.split("\n").map((line) => {
    if (!isChordLine(line)) return line;
    let out = "", debt = 0;
    for (const part of line.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { const keep = Math.max(1, part.length - debt); debt -= part.length - keep; out += " ".repeat(keep); continue; }
      const t = transposeChord(part, n); debt += t.length - part.length; out += t;
    }
    return out;
  }).join("\n");
}

/** Key of the song = root of its first chord. */
export function firstChord(text: string): string | null {
  for (const line of text.split("\n")) if (isChordLine(line)) return line.trim().split(/\s+/)[0] ?? null;
  return null;
}
