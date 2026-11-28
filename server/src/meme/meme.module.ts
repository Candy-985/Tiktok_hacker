import { Module } from '@nestjs/common';
import { MemeController } from './meme.controller';
import { MemeService } from './meme.service';
import { InspireService } from './inspire.service';
import { PetService } from './pet.service';
import { BattleService } from './battle.service';
import { CensorService } from './censor.service';

@Module({
  controllers: [MemeController],
  providers: [MemeService, InspireService, PetService, BattleService, CensorService],
  exports: [MemeService, InspireService, PetService, BattleService, CensorService],
})
export class MemeModule {}
