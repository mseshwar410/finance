import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { ThittamController } from './thittam.controller';
import { ThittamService } from './thittam.service';

@Module({
    imports: [DatabaseModule],
    controllers: [ThittamController],
    providers: [ThittamService],
    exports: [ThittamService]
})
export class ThittamModule {}
