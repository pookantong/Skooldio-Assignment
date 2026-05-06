import { Test, TestingModule } from '@nestjs/testing';
import { GameService } from './game.service';
import * as fs from 'fs/promises';
import { GameAction } from 'src/types/action.type';

jest.mock('fs/promises');

describe('GameService', () => {
  let service: GameService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GameService],
    }).compile();

    service = module.get<GameService>(GameService);

    (fs.mkdir as jest.Mock).mockResolvedValue(undefined);
    (fs.writeFile as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockRejectedValue(new Error('not found'));
  });

  it('should start game', async () => {
    const res = await service.startGame(1000);

    expect(res.game_id).toBeDefined();
    expect(res.state).toBe("WAITING_FOR_CUT");
    expect(res.balance).toBe(1000);
    expect(res.player_hand).toEqual([]);
    expect(res.dealer_hand_visible).toEqual([]);
    expect(res.player_score).toBe(0);
    expect(res.dealer_score).toBeNull();
    expect(res.winner).toBeNull();
  });

  it('should throw error if balance invalid', async () => {
    await expect(service.startGame(0)).rejects.toThrow(
      'ERR_INVALID_INITIAL_BALANCE',
    );
  });

  it('should handle CUT action', async () => {
    const game = await service.startGame(1000);

    const res = await service.handleAction(game.game_id, {
      action: GameAction.CUT,
      amount: 10,
    });

    expect(res.state).toBe('WAITING_FOR_BET');
  });

  it('should  throw error if CUT action is invalid 1', async () => {
    const game = await service.startGame(1000);

    await expect(
      service.handleAction(game.game_id, {
        action: GameAction.CUT,
        amount: -5,
      }),
    ).rejects.toThrow('ERR_INVALID_AMOUNT');
  });

  it('should  throw error if CUT action is invalid 2', async () => {
    const game = await service.startGame(1000);

    await expect(
      service.handleAction(game.game_id, {
        action: GameAction.CUT,
        amount: 53,
      }),
    ).rejects.toThrow('ERR_INVALID_AMOUNT');
  });

  it('should handle BET action', async () => {
    const game = await service.startGame(1000);

    await service.handleAction(game.game_id, {
      action: GameAction.CUT,
      amount: 10,
    });

    const res = await service.handleAction(game.game_id, {
      action: GameAction.BET,
      amount: 100,
    });

    expect(res.balance).toBeLessThan(1000);
    expect(res.player_hand.length).toBe(2);
    expect(res.dealer_hand_visible.length).toBeGreaterThanOrEqual(0);
  });

  it('should throw error if BET action is invalid 1', async () => {
    const game = await service.startGame(1000);

    await service.handleAction(game.game_id, {
      action: GameAction.CUT,
      amount: 10,
    });

    await expect(
      service.handleAction(game.game_id, {
        action: GameAction.BET,
        amount: -50,
      }),
    ).rejects.toThrow('ERR_INVALID_AMOUNT');
  });

  it('should throw error if BET action is invalid 2', async () => {
    const game = await service.startGame(1000);

    await service.handleAction(game.game_id, {
      action: GameAction.CUT,
      amount: 10,
    });

    await expect(
      service.handleAction(game.game_id, {
        action: GameAction.BET,
        amount: 10000,
      }),
    ).rejects.toThrow('ERR_INSUFFICIENT_FUNDS');
  });

  it('should handle STAY flow', async () => {
    const game = await service.startGame(1000);

    await service.handleAction(game.game_id, {
      action: GameAction.CUT,
      amount: 10,
    });

    await service.handleAction(game.game_id, {
      action: GameAction.BET,
      amount: 100,
    });

    const res = await service.handleAction(game.game_id, {
      action: GameAction.STAY,
    });

    expect(res.player_hand.length).toEqual(2);
    expect(res.dealer_hand_visible.length).toBeGreaterThanOrEqual(2);
    expect(res.dealer_score).toBeGreaterThanOrEqual(0);
    expect(res.state).toBe('ROUND_END');
    expect(res.winner).toBeDefined();
  });

  it('should handle DRAW flow', async () => {
    const game = await service.startGame(1000);

    await service.handleAction(game.game_id, {
      action: GameAction.CUT,
      amount: 10,
    });

    await service.handleAction(game.game_id, {
      action: GameAction.BET,
      amount: 100,
    });

    const res = await service.handleAction(game.game_id, {
      action: GameAction.DRAW,
    });

    expect(res.player_hand.length).toBeGreaterThan(2);
    expect(res.dealer_hand_visible.length).toBeGreaterThanOrEqual(2);
    expect(res.dealer_score).toBeGreaterThanOrEqual(0);
    expect(res.state).toBe('ROUND_END');
    expect(res.winner).toBeDefined();
  });

  
});
