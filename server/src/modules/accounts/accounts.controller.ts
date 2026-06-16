import {
    BadRequestException,
    Body,
    Controller,
    Get,
    HttpCode,
    Param,
    Patch,
    Post,
    Query,
    Request,
    UseGuards
} from '@nestjs/common';
import { RequestX } from '~/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AccountsService } from './accounts.service';
import { CreateAccountDto } from './dto/create-account.dto';

@Controller('accounts')
@UseGuards(JwtAuthGuard)
export class AccountsController {
    constructor(private readonly accountsService: AccountsService) {}

    @Get()
    async findAll(
        @Query('status') status: string,
        @Query('lineNumber') lineNumber: string,
        @Query('fromDate') fromDate: string,
        @Query('toDate') toDate: string,
        @Request() req: RequestX
    ) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const parsedLineNumber = lineNumber ? Number.parseInt(lineNumber, 10) : undefined;
        return this.accountsService.findAll(clientId, status, parsedLineNumber, fromDate, toDate);
    }

    @Get('next-number')
    async getNextAccountNumber(@Query('lineNumber') lineNumber: string, @Request() req: RequestX) {
        if (!lineNumber) {
            throw new BadRequestException('Line Number is required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const nextAccountNo = await this.accountsService.getNextAccountNumber(
            clientId,
            Number.parseInt(lineNumber, 10)
        );
        return { nextAccountNo };
    }

    @Get('check-customer/:customerCode')
    async checkCustomer(@Param('customerCode') customerCode: string, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.accountsService.checkCustomer(customerCode, clientId);
    }

    @Get('check-availability')
    async checkAvailability(@Query('accountNo') accountNo: string, @Request() req: RequestX) {
        if (!accountNo) {
            throw new BadRequestException('Account number is required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.accountsService.checkAvailability(accountNo, clientId);
    }

    @Get('search')
    async searchActiveAccount(@Query('accountNo') accountNo: string, @Request() req: RequestX) {
        if (!accountNo) {
            throw new BadRequestException('Account number is required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.accountsService.searchActiveAccount(accountNo, clientId);
    }

    @Get('search-details')
    async searchDetails(@Query('type') type: string, @Query('query') query: string, @Request() req: RequestX) {
        if (!type || !query) {
            throw new BadRequestException('Type and query are required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.accountsService.searchDetails(clientId, type, query);
    }

    @Patch(':id/close')
    async closeAccount(
        @Param('id') id: string,
        @Body() body: { discount?: number; penalty?: number },
        @Request() req: RequestX
    ) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.accountsService.closeAccount(
            clientId,
            Number.parseInt(id, 10),
            Number.parseInt(superAdminId),
            body.discount,
            body.penalty
        );
    }

    @HttpCode(201)
    @Post()
    async create(@Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        // Validate using Zod schema
        const validationResult = CreateAccountDto.safeParse(body);
        if (!validationResult.success) {
            const errors = validationResult.error.errors.map(err => err.message).join(', ');
            throw new BadRequestException(errors);
        }

        return this.accountsService.create(clientId, validationResult.data, Number.parseInt(superAdminId));
    }
}
