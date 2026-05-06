import { BadRequestException } from "@nestjs/common/exceptions/bad-request.exception";
import { Card } from "src/types/card.type";
import { GameState } from "src/types/game-state.type";

export class Game {
  private s: GameState;

  constructor(initialBalance: number) {
    this.s = {
      state: "WAITING_FOR_CUT",
      balance: initialBalance,
      betAmount: 0,
      deck: this.createDeck(),
      playerHand: [],
      dealerHand: [],
      playerScore: 0,
      dealerScore: null,
      winner: null,
    };
  }

  static fromState(state: GameState) {
    const g = new Game(state.balance);
    g.s = { ...state };
    return g;
  }

  getState() {
    return { ...this.s };
  }

  cut(amount: number) {
    if (this.s.state !== "WAITING_FOR_CUT")
      throw new BadRequestException("ERR_INVALID_STATE");

    if (
      !Number.isInteger(amount) ||
      amount <= 0 ||
      amount >= this.s.deck.length
    )
      throw new BadRequestException("ERR_INVALID_AMOUNT");

    const bottom = this.s.deck.slice(0, amount);
    const top = this.s.deck.slice(amount);

    // อันนี้ผมให้ deck เรียงจากล่างไปบนสุดครับ
    this.s.deck = [...top, ...bottom];

    this.s.state = "WAITING_FOR_BET";
  }

  bet(amount: number) {
    if (this.s.state !== "WAITING_FOR_BET")
      throw new BadRequestException("ERR_INVALID_STATE");
    if (!Number.isInteger(amount) || amount <= 0)
      throw new BadRequestException("ERR_INVALID_AMOUNT");
    if (amount > this.s.balance)
      throw new BadRequestException("ERR_INSUFFICIENT_FUNDS");

    this.s.betAmount = amount;
    this.s.balance -= amount;

    this.s.playerHand = [this.drawCard(), this.drawCard()];
    this.s.dealerHand = [this.drawCard(), this.drawCard()];

    this.updateScore();

    const playerPok = this.isPok(this.s.playerScore);
    const dealerPok = this.isPok(this.s.dealerScore!);

    if (playerPok || dealerPok) {
      this.endRound();
      return;
    }

    this.s.state = "WAITING_FOR_DECISION";
  }

  draw() {
    if (this.s.state !== "WAITING_FOR_DECISION")
      throw new BadRequestException("ERR_INVALID_STATE");
    this.s.playerHand.push(this.drawCard());
    this.updateScore();
    this.dealerTurn();
    this.endRound();
  }

  stay() {
    if (this.s.state !== "WAITING_FOR_DECISION")
      throw new BadRequestException("ERR_INVALID_STATE");
    this.dealerTurn();
    this.endRound();
  }

  nextRound() {
    if (this.s.state !== "ROUND_END")
      throw new BadRequestException("ERR_INVALID_STATE");

    this.s = {
      ...this.s,
      state: "WAITING_FOR_CUT",
      betAmount: 0,
      deck: this.createDeck(),
      playerHand: [],
      dealerHand: [],
      playerScore: 0,
      dealerScore: null,
      winner: null,
    };
  }

  private createDeck(): Card[] {
    const suits = ["Spades", "Hearts", "Diamonds", "Clubs"];
    const ranks = [
      "A",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
      "J",
      "Q",
      "K",
    ];

    const deck: Card[] = [];

    for (const suit of suits) {
      for (const rank of ranks) {
        deck.push({
          rank,
          suit,
          value: this.getCardValue(rank),
        });
      }
    }

    return this.shuffle(deck);
  }

  private shuffle(deck: Card[]): Card[] {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  private getCardValue(rank: string): number {
    if (rank === "A") return 1;
    if (["10", "J", "Q", "K"].includes(rank)) return 0;
    return parseInt(rank);
  }

  private isPok(score: number) {
    return score === 8 || score === 9;
  }

  private drawCard(): Card {
    const card = this.s.deck.pop()!;
    return card;
  }

  private calculateScore(hand: Card[]): number {
    const sum = hand.reduce((acc, c) => acc + c.value, 0);
    return sum % 10;
  }

  private updateScore() {
    this.s.playerScore = this.calculateScore(this.s.playerHand);
    this.s.dealerScore = this.calculateScore(this.s.dealerHand);
  }

  private dealerTurn() {
    if (this.calculateScore(this.s.dealerHand) < 4) {
      this.s.dealerHand.push(this.drawCard());
    }

    this.updateScore();
  }

  private endRound() {
    const p = this.s.playerScore;
    const d = this.s.dealerScore!;

    if (p > d) {
      this.s.winner = "Player";
      this.s.balance += this.s.betAmount * 2;
    } else if (p < d) {
      this.s.winner = "Dealer";
    } else {
      this.s.winner = "Tie";
      this.s.balance += this.s.betAmount;
    }

    this.s.state = "ROUND_END";
  }
}
