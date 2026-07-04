import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ClsModule } from 'nestjs-cls';
import { AccountsModule } from './modules/accounts/accounts.module';
import { AddNewAddressModule } from './modules/addNewAddress/addNewAddress.module';
import { AuthModule } from './modules/auth/auth.module';
import { CashInHandModule } from './modules/cash-in-hand/cash-in-hand.module';
import { ClientsModule } from './modules/clients/clients.module';
import { CollectionsModule } from './modules/collections/collections.module';
import { ExpenseMasterModule } from './modules/expense-master/expense-master.module';
import { HealthModule } from './modules/health/health.module';
import { LinesModule } from './modules/lines/lines.module';
import { LoginModule } from './modules/login/login.module';
import { RoleModule } from './modules/roles/roles.module';
import { UsersModule } from './modules/users/users.module';
import { VouchersModule } from './modules/vouchers/vouchers.module';
import { ChitsModule } from './modules/chits/chits.module';
import { ThittamModule } from './modules/thittam/thittam.module';

@Module({
    imports: [
        ScheduleModule.forRoot(),
        AuthModule,
        RoleModule,
        LoginModule,
        ClientsModule,

        AddNewAddressModule,
        LinesModule,
        AccountsModule,
        CollectionsModule,
        ExpenseMasterModule,
        CashInHandModule,
        UsersModule,
        VouchersModule,
        ChitsModule,
        ThittamModule,
        HealthModule,
        ClsModule.forRoot({
            global: true,
            middleware: { mount: true }
        })
    ],
    controllers: [],
    providers: []
})
export class AppModule { }
