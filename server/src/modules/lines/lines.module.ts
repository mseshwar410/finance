import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { LinesController } from './lines.controller';
import { LinesService } from './lines.service';

@Module({
    imports: [DatabaseModule],
    controllers: [LinesController],
    providers: [LinesService],
    exports: [LinesService]
})
export class LinesModule {}
