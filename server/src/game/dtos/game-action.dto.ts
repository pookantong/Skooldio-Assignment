import { GameAction } from "src/types/action.type";

export class GameActionDto {
  action!: GameAction;
  amount?: number;
}
