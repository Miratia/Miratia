// Tests du niveau et du passage de niveau (lib/level.ts). Lancer : npm test

import { describe, expect, it } from "vitest";
import { getLevel, getLevelChange } from "./level";

describe("niveau", () => {
  it("niveau = partie entière de (total ÷ 100) + 1, progression = reste", () => {
    expect(getLevel(0)).toEqual({ level: 1, progress: 0 });
    expect(getLevel(73)).toEqual({ level: 1, progress: 73 });
    expect(getLevel(100)).toEqual({ level: 2, progress: 0 });
    expect(getLevel(113)).toEqual({ level: 2, progress: 13 });
  });
});

describe("passage de niveau après un bilan", () => {
  it("sans changement de niveau", () => {
    expect(getLevelChange(20, 50)).toEqual({
      before: { level: 1, progress: 20 },
      after: { level: 1, progress: 70 },
      levelUp: false,
    });
  });

  it("exemple du cahier : 73 points puis 40 = un niveau gagné, 13 vers le suivant", () => {
    expect(getLevelChange(73, 40)).toEqual({
      before: { level: 1, progress: 73 },
      after: { level: 2, progress: 13 },
      levelUp: true,
    });
  });

  it("arrivée pile sur le cap : niveau suivant, progression 0", () => {
    expect(getLevelChange(160, 40)).toEqual({
      before: { level: 2, progress: 60 },
      after: { level: 3, progress: 0 },
      levelUp: true,
    });
  });

  it("semaine parfaite depuis 0 : niveau 2", () => {
    expect(getLevelChange(0, 100)).toEqual({
      before: { level: 1, progress: 0 },
      after: { level: 2, progress: 0 },
      levelUp: true,
    });
  });

  it("score de 0 : rien ne bouge", () => {
    expect(getLevelChange(150, 0)).toEqual({
      before: { level: 2, progress: 50 },
      after: { level: 2, progress: 50 },
      levelUp: false,
    });
  });
});
