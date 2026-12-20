import { BadRequestException, Body, Controller, Get, Post, Query, Request, UseGuards } from '@nestjs/common';
import { RequestX } from '~/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CollectionsService } from './collections.service';

@Controller('collection/order')
@UseGuards(JwtAuthGuard)
export class CollectionOrderController {
    constructor(private readonly collectionsService: CollectionsService) { }

    @Get()
    async getCollectionOrder(@Request() req: RequestX, @Query('lineNumber') lineNumber?: string) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.collectionsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const parsedLineNumber = lineNumber ? Number.parseInt(lineNumber, 10) : undefined;
        const accounts = await this.collectionsService.getActiveAccountsForOrdering(clientId, parsedLineNumber);

        return accounts.map(acc => ({
            id: acc.id,
            accountNumber: acc.accountNo,
            order: acc.collectionOrder,
            customerName: acc.customer?.name || '',
            lineNumber: acc.lineNumber,
            status: acc.status,
            weeklyDay: acc.weeklyDay,
            address: acc.customer?.address || '',
            phone: acc.customer?.phone || acc.customer?.mobileNumber || '',
            customerCode: acc.customer?.customerCode || null
        }));
    }

    @Post()
    async saveCollectionOrder(@Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.collectionsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        if (!body.accounts || !Array.isArray(body.accounts)) {
            throw new BadRequestException('Accounts list must be an array');
        }

        const parsedLineNumber = body.lineNumber ? Number.parseInt(body.lineNumber, 10) : undefined;
        await this.collectionsService.updateCollectionOrder(clientId, body.accounts, parsedLineNumber);
        return { success: true, message: 'Collection order saved successfully' };
    }
}
