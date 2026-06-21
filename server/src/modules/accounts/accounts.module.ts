import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';
import { ActiveDaysSchedulerService } from './active-days-scheduler.service';

@Module({
    imports: [DatabaseModule],
    controllers: [AccountsController],
    providers: [AccountsService, ActiveDaysSchedulerService],
    exports: [AccountsService]
})
export class AccountsModule {}
