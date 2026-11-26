import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import { ComparePlayersDto } from './dto/compare-players.dto.js';
import { QueryPlayersDto } from './dto/query-players.dto.js';
import { PlayersService } from './players.service.js';

@Controller('players')
@UseGuards(JwtAuthGuard)
export class PlayersController {
  constructor(private readonly playersService: PlayersService) {}

  @Get()
  findAll(@Query() query: QueryPlayersDto) {
    return this.playersService.findAll(query);
  }

  // Declared before :id so "discovery" is never captured as a player ID param
  @Get('discovery')
  @UseGuards(WorkspaceGuard)
  discovery() {
    return this.playersService.getDiscoveryCohorts();
  }

  // Declared before :id so "compare" is never captured as a player ID param
  @Get('compare')
  compare(@Query() query: ComparePlayersDto) {
    return this.playersService.comparePlayers(query.ids);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.playersService.findOne(id);
  }
}
