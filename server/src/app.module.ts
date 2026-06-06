import { Module } from '@nestjs/common';
import { ClsModule } from 'nestjs-cls';
import { AddNewAddressModule } from './modules/addNewAddress/addNewAddress.module';
import { AuthModule } from './modules/auth/auth.module';
import { ClientsModule } from './modules/clients/clients.module';
import { LoginModule } from './modules/login/login.module';
import { RoleModule } from './modules/roles/roles.module';
import { LinesModule } from './modules/lines/lines.module';
import { AccountsModule } from './modules/accounts/accounts.module';
import { CollectionsModule } from './modules/collections/collections.module';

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
        ClsModule.forRoot({
            global: true,
            middleware: { mount: true }
        })
    ],
    controllers: [],
    providers: []
})
export class AppModule {}
