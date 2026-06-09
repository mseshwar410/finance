import {
    BadRequestException,
    Body,
    Controller,
    Get,
    HttpCode,
    Post,
    Request,
    Query,
    Param,
    UseGuards
} from '@nestjs/common';
import { RequestX } from '~/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CollectionsService } from './collections.service';
import { SaveCollectionDto } from './dto/collections.dto';

@Controller('collections')
@UseGuards(JwtAuthGuard)
export class CollectionsController {
    constructor(private readonly collectionsService: CollectionsService) {}

    @HttpCode(200)
    @Post()
    async upsertCollection(@Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.collectionsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const validationResult = SaveCollectionDto.safeParse(body);
        if (!validationResult.success) {
            const errors = validationResult.error.errors.map(err => err.message).join(', ');
            throw new BadRequestException(errors);
        }

        return this.collectionsService.upsertCollection(clientId, validationResult.data, Number.parseInt(superAdminId));
    }

    @Get('account/:loanAccountId')
    async getHistoryForAccount(@Param('loanAccountId') loanAccountId: string, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.collectionsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.collectionsService.getHistoryForAccount(clientId, Number.parseInt(loanAccountId, 10));
    }

    @Get('date')
    async getCollectionsByDate(
        @Query('date') date: string,
        @Query('lineNumber') lineNumber: string,
        @Request() req: RequestX
    ) {
        if (!date) {
            throw new BadRequestException('Date is required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.collectionsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const parsedLineNumber = lineNumber ? Number.parseInt(lineNumber, 10) : undefined;
        return this.collectionsService.getCollectionsByDate(clientId, date, parsedLineNumber);
    }
}
