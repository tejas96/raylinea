import { Module } from '@nestjs/common';
import { SavedPartsController } from './saved-parts.controller';
import { SavedPartsRepository } from './saved-parts.repository';
import { SavedPartsService } from './saved-parts.service';

/** The company's saved cable, electrical and structure parts. */
@Module({
  controllers: [SavedPartsController],
  providers: [SavedPartsService, SavedPartsRepository],
})
export class SavedPartsModule {}
