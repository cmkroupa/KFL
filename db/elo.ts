export const STARTING_ELO = 1000;
const K = 32;

export const average = (numbers: number[]) =>
  numbers.reduce((a, b) => a + b, 0) / numbers.length;

export function chanceToWin(team: number[], opponents: number[]) {
  return 1 / (1 + 10 ** ((average(opponents) - average(team)) / 400));
}

function marginMultiplier(margin: number) {
  return Math.min(11 + margin, 20) / 10;
}

// What each winner gains and each loser drops.
export function pointsForWin(chance: number, margin: number) {
  return Math.round(K * (1 - chance) * marginMultiplier(margin));
}
