import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { CashInHandController } from './cash-in-hand.controller';
import { CashInHandService } from './cash-in-hand.service';

@Module({
    imports: [DatabaseModule],
    controllers: [CashInHandController],
    providers: [CashInHandService],
    exports: [CashInHandService]
})
export class CashInHandModule {}
