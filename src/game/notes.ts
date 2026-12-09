import { field, type Game, type Point } from "./state.js";

export function note(game: Game, at: Point, text: string, color: string): void {
  // Notes made together stack upwards, and stay clear of the road's edges.
  const stacked = game.notes.filter((other) => other.age < 0.5).length;
  const x = Math.min(field.width - 80, Math.max(80, at.x));
  game.notes.push({ x, y: at.y - 14 * stacked, text, color, age: 0 });
}
