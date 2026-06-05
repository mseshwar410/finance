import { Module } from '@nestjs/common';
import { StrategyModule } from '../auth/strategies';
import { DatabaseModule } from '../database/database.module';
import { ClientsController } from './clients.controller';
import { ClientsService } from './clients.service';

@Module({
    imports: [DatabaseModule, StrategyModule],
    controllers: [ClientsController],
    providers: [ClientsService],
    exports: [ClientsService]
})
export class ClientsModule {}
