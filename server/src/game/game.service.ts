import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GameActionDto } from './dtos/game-action.dto';
import { Game } from './models/game.model';
import { join } from 'path/win32';
import { randomUUID } from 'crypto';
import { promises } from 'fs';
import { GameAction } from 'src/types/action.type';

type PersistedGame = {
  id: string;
  data: any;
};

@Injectable()
export class GameService {
  private dataDir = join(process.cwd(), "src", "data");

  async startGame(initial_balance: number) {
    const id = randomUUID();
    if (initial_balance <= 0) {
      throw new BadRequestException("ERR_INVALID_INITIAL_BALANCE");
    }
    const game = new Game(initial_balance);

    await this.save(id, game);

    return this.buildResponse(id, game);
  }

  async handleAction(id: string, dto: GameActionDto) {
    const game = await this.load(id);
    if (!game) {
      throw new NotFoundException("ERR_SESSION_NOT_FOUND");
    }

    try {
      this.dispatch(game, dto);
    } catch (err: any) {
      throw new BadRequestException(err.message);
    }

    await this.save(id, game);

    return this.buildResponse(id, game);
  }

  private dispatch(game: Game, dto: GameActionDto) {
    const { action, amount } = dto;

    const actionMap: Record<GameAction, () => void> = {
      [GameAction.CUT]: () => game.cut(amount!),
      [GameAction.BET]: () => game.bet(amount!),
      [GameAction.DRAW]: () => game.draw(),
      [GameAction.STAY]: () => game.stay(),
      [GameAction.NEXT_ROUND]: () => game.nextRound(),
    };

    actionMap[action]();
  }

  private filePath(id: string) {
    return join(this.dataDir, `${id}.json`);
  }

  private async save(id: string, game: Game) {
    await promises.mkdir(this.dataDir, { recursive: true });
    const payload: PersistedGame = {
      id,
      data: game.getState(),
    };

    await promises.writeFile(
      this.filePath(id),
      JSON.stringify(payload, null, 2),
      "utf-8",
    );
  }

  private async load(id: string): Promise<Game | null> {
    try {
      const raw = await promises.readFile(this.filePath(id), "utf-8");
      const parsed: PersistedGame = JSON.parse(raw);
      return Game.fromState(parsed.data);
    } catch {
      return null;
    }
  }

  private maskDealer(state: any) {
    if (state.state !== "ROUND_END") {
      return [];
    }
    return state.dealerHand;
  }

  private buildResponse(id: string, game: Game) {
    const state = game.getState();

    return {
      game_id: id,
      state: state.state,
      balance: state.balance,
      player_hand: state.playerHand,
      dealer_hand_visible: this.maskDealer(state),
      player_score: state.playerScore,
      dealer_score: state.state === "ROUND_END" ? state.dealerScore : null,
      winner: state.winner,
    };
  }
}
