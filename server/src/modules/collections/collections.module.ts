import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { CollectionsController } from './collections.controller';
import { CollectionsService } from './collections.service';
import { CollectionOrderController } from './collection-order.controller';

@Module({
    imports: [DatabaseModule],
    controllers: [CollectionsController, CollectionOrderController],
    providers: [CollectionsService]
})
export class CollectionsModule {}
