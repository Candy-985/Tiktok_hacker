import { Module } from '@nestjs/common';
import { CardDataController } from './card-data.controller';
import { CardDataService } from './card-data.service';
import { MemeModule } from '../meme/meme.module';

@Module({
  imports: [MemeModule],
  controllers: [CardDataController],
  providers: [CardDataService],
  exports: [CardDataService],
})
export class CardDataModule {}
