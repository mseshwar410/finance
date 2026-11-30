import {
    BadRequestException,
    Body,
    Controller,
    ForbiddenException,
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
import { UpdateAccountDto } from './dto/update-account.dto';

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

    @Patch('customer/:customerCode/credit-limit')
    async updateCustomerCreditLimit(
        @Param('customerCode') customerCode: string,
        @Body() body: { creditLimit: number | string },
        @Request() req: RequestX
    ) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;
        const parsedLimit = typeof body.creditLimit === 'string' ? Number.parseFloat(body.creditLimit) : body.creditLimit;
        if (parsedLimit === undefined || parsedLimit === null || isNaN(parsedLimit) || parsedLimit < 0) {
            throw new BadRequestException('A valid non-negative credit limit is required');
        }
        return this.accountsService.updateCustomerCreditLimit(customerCode, parsedLimit, Number.parseInt(superAdminId));
    }

    @Get('check-availability')
    async checkAvailability(
        @Query('accountNo') accountNo: string,
        @Query('lineNumber') lineNumber: string,
        @Request() req: RequestX
    ) {
        if (!accountNo) {
            throw new BadRequestException('Account number is required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const parsedLineNumber = lineNumber ? Number.parseInt(lineNumber, 10) : undefined;
        return this.accountsService.checkAvailability(accountNo, clientId, parsedLineNumber);
    }

    @Get('search')
    async searchActiveAccount(
        @Query('accountNo') accountNo: string,
        @Query('lineNumber') lineNumber: string,
        @Request() req: RequestX
    ) {
        if (!accountNo) {
            throw new BadRequestException('Account number is required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const parsedLineNumber = lineNumber ? Number.parseInt(lineNumber, 10) : undefined;
        return this.accountsService.searchActiveAccount(accountNo, clientId, parsedLineNumber);
    }

    @Get('line-view')
    async getLineView(
        @Query('lineNumber') lineNumber: string,
        @Query('repType') repType: string,
        @Query('fromRange') fromRange: string,
        @Query('toRange') toRange: string,
        @Request() req: RequestX
    ) {
        if (!lineNumber) {
            throw new BadRequestException('Line number is required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const parsedLineNumber = Number.parseInt(lineNumber, 10);
        const parsedFromRange = fromRange ? Number.parseInt(fromRange, 10) : undefined;
        const parsedToRange = toRange ? Number.parseInt(toRange, 10) : undefined;

        return this.accountsService.getLineViewReport(
            clientId,
            parsedLineNumber,
            repType,
            parsedFromRange,
            parsedToRange
        );
    }

    @Get('search-details')
    async searchDetails(
        @Query('type') type: string,
        @Query('query') query: string,
        @Query('lineNumber') lineNumber: string,
        @Request() req: RequestX
    ) {
        if (!type || !query) {
            throw new BadRequestException('Type and query are required');
        }

        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const parsedLineNumber = lineNumber ? Number.parseInt(lineNumber, 10) : undefined;
        return this.accountsService.searchDetails(clientId, type, query, parsedLineNumber);
    }

    @Patch(':id/close')
    async closeAccount(
        @Param('id') id: string,
        @Body() body: { discount?: number; penalty?: number; closedDate?: string },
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
            body.penalty,
            body.closedDate
        );
    }

    @Patch(':id/reopen')
    async reopenAccount(
        @Param('id') id: string,
        @Request() req: RequestX
    ) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.accountsService.reopenAccount(
            clientId,
            Number.parseInt(id, 10),
            Number.parseInt(superAdminId)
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

    @Get(':id')
    async findOne(@Param('id') id: string, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.accountsService.findOne(clientId, Number.parseInt(id, 10));
    }

    @Patch(':id')
    async update(@Param('id') id: string, @Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const role = user.role;
        if (role !== 'super_admin' && role !== 'admin') {
            throw new ForbiddenException('Only admin and superadmin are allowed to edit account details');
        }

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const validationResult = UpdateAccountDto.safeParse(body);
        if (!validationResult.success) {
            const errors = validationResult.error.errors.map(err => err.message).join(', ');
            throw new BadRequestException(errors);
        }

        return this.accountsService.update(
            clientId,
            Number.parseInt(id, 10),
            validationResult.data,
            Number.parseInt(superAdminId)
        );
    }

    @HttpCode(200)
    @Post('import')
    async importAccounts(@Body() body: { lineNumber: number; accounts: any[] }, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        if (!body.lineNumber) {
            throw new BadRequestException('Line number is required');
        }

        if (!Array.isArray(body.accounts) || body.accounts.length === 0) {
            throw new BadRequestException('No accounts data provided');
        }

        return this.accountsService.importAccounts(
            clientId,
            body.lineNumber,
            body.accounts,
            Number.parseInt(superAdminId)
        );
    }
}
