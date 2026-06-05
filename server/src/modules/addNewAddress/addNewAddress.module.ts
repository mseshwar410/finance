import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { AddNewAddressController } from './addNewAddress.controller';
import { AddNewAddressService } from './addNewAddress.service';

@Module({
    imports: [DatabaseModule],
    controllers: [AddNewAddressController],
    providers: [AddNewAddressService],
    exports: [AddNewAddressService]
})
export class AddNewAddressModule {}
