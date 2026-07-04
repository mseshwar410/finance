import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { ChitsController } from './chits.controller';
import { ChitsService } from './chits.service';

@Module({
    imports: [DatabaseModule],
    controllers: [ChitsController],
    providers: [ChitsService]
})
export class ChitsModule {}
