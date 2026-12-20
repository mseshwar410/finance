import { BadRequestException, Controller, Get, Query, Request, UseGuards } from '@nestjs/common';
import { RequestX } from '~/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ThittamService } from './thittam.service';

@Controller('thittam')
@UseGuards(JwtAuthGuard)
export class ThittamController {
    constructor(private readonly thittamService: ThittamService) {}

    @Get('report')
    async getThittamReport(
        @Query('lineNumber') lineNumberStr: string,
        @Query('date') dateStr: string,
        @Request() req: RequestX
    ) {
        if (!lineNumberStr || !dateStr) {
            throw new BadRequestException('lineNumber and date are required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.thittamService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const lineNumber = Number.parseInt(lineNumberStr, 10);
        if (isNaN(lineNumber)) {
            throw new BadRequestException('Invalid lineNumber');
        }

        try {
            return await this.thittamService.getThittamReport(clientId, lineNumber, dateStr);
        } catch (err) {
            throw new BadRequestException(err.message);
        }
    }

    @Get('monthly')
    async getMonthlyThittam(
        @Query('month') monthStr: string | undefined,
        @Query('fromDate') fromDateStr: string | undefined,
        @Query('toDate') toDateStr: string | undefined,
        @Query('lineNumber') lineNumberStr: string | undefined,
        @Request() req: RequestX
    ) {
        const hasRange = Boolean(fromDateStr && toDateStr);
        const hasMonth = Boolean(monthStr && /^\d{4}-\d{2}$/.test(monthStr.trim()));
        if (!hasRange && !hasMonth) {
            throw new BadRequestException('fromDate & toDate (YYYY-MM-DD) or month (YYYY-MM) is required');
        }

        const user = req.user as any;
        const superAdminId = user?.sub || user?.id;
        const clientId = user?.clientId || await this.thittamService.getClientIdBySuperAdmin(Number.parseInt(String(superAdminId || ''), 10));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        let parsedLineNumber: number | undefined;
        if (lineNumberStr && lineNumberStr !== 'all') {
            parsedLineNumber = Number.parseInt(lineNumberStr, 10);
            if (isNaN(parsedLineNumber)) {
                throw new BadRequestException('Invalid lineNumber');
            }
        }

        try {
            return await this.thittamService.getDailyThittamMonthWise(
                clientId,
                monthStr?.trim(),
                parsedLineNumber,
                fromDateStr?.trim(),
                toDateStr?.trim()
            );
        } catch (err) {
            throw new BadRequestException(err.message);
        }
    }
}
