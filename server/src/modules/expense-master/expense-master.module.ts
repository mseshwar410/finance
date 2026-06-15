import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { ExpenseMasterController } from './expense-master.controller';
import { ExpenseMasterService } from './expense-master.service';

@Module({
    imports: [DatabaseModule],
    controllers: [ExpenseMasterController],
    providers: [ExpenseMasterService],
    exports: [ExpenseMasterService]
})
export class ExpenseMasterModule {}
