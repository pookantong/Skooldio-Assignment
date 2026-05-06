import { Card } from './card.type';

export type GameStateType =
  | "WAITING_FOR_CUT"
  | "WAITING_FOR_BET"
  | "WAITING_FOR_DECISION"
  | "ROUND_END";

export type GameState = {
  state: GameStateType;
  balance: number;
  betAmount: number;
  deck: Card[];
  playerHand: Card[];
  dealerHand: Card[];
  playerScore: number;
  dealerScore: number | null;
  winner: "Player" | "Dealer" | "Tie" | null;
};
