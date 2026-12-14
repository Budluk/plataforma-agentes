import { describe, expect, it } from "vitest";
import { transposeChord, transposeSheet, isChordLine, firstChord } from "@/lib/core/chords";

describe("cifras", () => {
  it("transpõe acordes com baixo e qualidade", () => {
    expect(transposeChord("Am7", 2)).toBe("Bm7");
    expect(transposeChord("G/B", 1)).toBe("G#/C");
    expect(transposeChord("Bb", 2)).toBe("C");
    expect(transposeChord("C", -1)).toBe("B");
  });
  it("só altera linhas de acordes", () => {
    expect(isChordLine("C   G   Am  F")).toBe(true);
    expect(isChordLine("Eu sei que vou te amar")).toBe(false);
    expect(transposeSheet("C   G\nLetra aqui", 2)).toBe("D   A\nLetra aqui");
  });
  it("descobre o tom pelo primeiro acorde", () => {
    expect(firstChord("Intro\nG  D  Em\nletra")).toBe("G");
  });
});
