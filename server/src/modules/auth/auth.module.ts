import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database';
import { MailModule } from '../mail/mail.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { StrategyModule } from './strategies';

@Module({
    imports: [StrategyModule, DatabaseModule, MailModule],
    controllers: [AuthController],
    providers: [AuthService]
})
export class AuthModule {}

