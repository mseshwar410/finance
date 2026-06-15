import { Module } from '@nestjs/common';
import { ClsModule } from 'nestjs-cls';
import { AccountsModule } from './modules/accounts/accounts.module';
import { AddNewAddressModule } from './modules/addNewAddress/addNewAddress.module';
import { AuthModule } from './modules/auth/auth.module';
import { ClientsModule } from './modules/clients/clients.module';
import { CollectionsModule } from './modules/collections/collections.module';
import { ExpenseMasterModule } from './modules/expense-master/expense-master.module';
import { CashInHandModule } from './modules/cash-in-hand/cash-in-hand.module';
import { LinesModule } from './modules/lines/lines.module';
import { LoginModule } from './modules/login/login.module';
import { RoleModule } from './modules/roles/roles.module';
import { UsersModule } from './modules/users/users.module';

@Module({
    imports: [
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
        ClsModule.forRoot({
            global: true,
            middleware: { mount: true }
        })
    ],
    controllers: [],
    providers: []
})
export class AppModule {}
