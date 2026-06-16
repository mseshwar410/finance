import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { CollectionOrderController } from './collection-order.controller';
import { CollectionsController } from './collections.controller';
import { CollectionsService } from './collections.service';

@Module({
    imports: [DatabaseModule],
    controllers: [CollectionsController, CollectionOrderController],
    providers: [CollectionsService]
})
export class CollectionsModule {}
