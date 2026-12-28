export const STARTING_ELO = 1000;
const K = 32; // points for a win nobody thought possible, before the margin

export const average = (numbers: number[]) =>
  numbers.reduce((a, b) => a + b, 0) / numbers.length;

// From 0 to 1. A team is rated by the average of its players.
export function chanceToWin(team: number[], opponents: number[]) {
  return 1 / (1 + 10 ** ((average(opponents) - average(team)) / 400));
}

// Winning by 1 is worth 1x. Each extra goal adds 10%, up to 2x.
function marginMultiplier(margin: number) {
  return Math.min(9 + margin, 20) / 10;
}

// What each winner gains and each loser drops.
export function pointsForWin(chance: number, margin: number) {
  return Math.round(K * (1 - chance) * marginMultiplier(margin));
}
