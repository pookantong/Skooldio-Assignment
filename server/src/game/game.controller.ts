import { Body, Controller, Param, Post } from '@nestjs/common';
import { GameService } from './game.service';
import { GameStartDto } from './dtos/game-start.dto';
import { GameActionDto } from './dtos/game-action.dto';

@Controller('game')
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Post("start")
  start(@Body() body: GameStartDto) {
    return this.gameService.startGame(body.initial_balance);
  }

  @Post(":id/action")
  action(@Param("id") id: string, @Body() body: GameActionDto) {
    return this.gameService.handleAction(id, body);
  }
}
