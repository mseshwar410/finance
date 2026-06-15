import {
    BadRequestException,
    Body,
    Controller,
    Get,
    Post,
    Query,
    Request,
    UseGuards
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CashInHandService } from './cash-in-hand.service';

@Controller('cash-in-hand')
@UseGuards(JwtAuthGuard)
export class CashInHandController {
    constructor(private readonly cashInHandService: CashInHandService) {}

    @Get()
    async getEntry(
        @Query('lineNumber') lineNumber: string,
        @Query('date') date: string,
        @Request() req: any
    ) {
        if (!lineNumber || !date) {
            throw new BadRequestException('lineNumber and date are required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.cashInHandService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const parsedLineNumber = Number.parseInt(lineNumber, 10);
        if (isNaN(parsedLineNumber)) {
            throw new BadRequestException('Invalid lineNumber');
        }

        const entry = await this.cashInHandService.getEntry(clientId, parsedLineNumber, date);
        return entry;
    }

    @Post()
    async saveEntry(@Body() body: any, @Request() req: any) {
        if (!body.lineNumber || !body.date) {
            throw new BadRequestException('lineNumber and date are required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.cashInHandService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const entry = await this.cashInHandService.upsertEntry(clientId, body, Number.parseInt(superAdminId));
        return entry;
    }
}
