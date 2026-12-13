export const BOSS_DURATION = 4;
const cues = [
  { caption: ["SHOW YOUR", "WORKING!"], offset: 0 },
  { caption: ["STUPID", "MISTAKE!"], offset: 1.3 },
  { caption: ["CHECK IT", "AGAIN!"], offset: 2.6 },
];
export function bossCue(t: number) {
  return [...cues].reverse().find((x) => t >= x.offset) ?? cues[0];
}
export function bossEnergy(t: number) {
  return Math.abs(Math.sin(t * 19)) * 0.65;
}
