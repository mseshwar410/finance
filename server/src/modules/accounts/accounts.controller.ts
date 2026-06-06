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
import { AccountsService } from './accounts.service';
import { CreateAccountDto } from './dto/create-account.dto';

@Controller('accounts')
@UseGuards(JwtAuthGuard)
export class AccountsController {
    constructor(private readonly accountsService: AccountsService) {}

    @Get()
    async findAll(@Query('status') status: string, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.accountsService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.accountsService.findAll(clientId, status);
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

        return this.accountsService.create(clientId, validationResult.data);
    }
}
