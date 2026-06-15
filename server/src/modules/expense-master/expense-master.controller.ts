import {
    BadRequestException,
    Body,
    Controller,
    Get,
    HttpCode,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    Request,
    UseGuards
} from '@nestjs/common';
import { RequestX } from '~/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateExpenseMasterDto, UpdateExpenseMasterDto } from './dto/create-expense-master.dto';
import { ExpenseMasterService } from './expense-master.service';

@Controller('expense-masters')
@UseGuards(JwtAuthGuard)
export class ExpenseMasterController {
    constructor(private readonly expenseMasterService: ExpenseMasterService) {}

    @Post()
    @HttpCode(201)
    async create(@Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.expenseMasterService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        // Validate using Zod
        const validatedData = CreateExpenseMasterDto.parse({
            ...body,
            clientId
        });

        return this.expenseMasterService.create(clientId, validatedData);
    }

    @Get()
    async findAll(@Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.expenseMasterService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.expenseMasterService.findAll(clientId);
    }

    @Get(':id')
    async findOne(@Param('id', ParseIntPipe) id: number, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.expenseMasterService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.expenseMasterService.findOne(id, clientId);
    }

    @Patch(':id')
    async update(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.expenseMasterService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        // Validate using Zod
        const validatedData = UpdateExpenseMasterDto.parse(body);

        return this.expenseMasterService.update(id, clientId, validatedData);
    }
}
