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
    Query,
    Request,
    UseGuards,
    Delete
} from '@nestjs/common';
import { RequestX } from '~/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateVoucherDto, UpdateVoucherDto } from './dto/create-voucher.dto';
import { VouchersService } from './vouchers.service';

@Controller('vouchers')
@UseGuards(JwtAuthGuard)
export class VouchersController {
    constructor(private readonly vouchersService: VouchersService) {}

    @Post()
    @HttpCode(201)
    async create(@Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.vouchersService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        // Validate using Zod
        const validatedData = CreateVoucherDto.parse(body);

        return this.vouchersService.create(clientId, validatedData, Number.parseInt(superAdminId));
    }

    @Get()
    async findAll(@Query() query: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.vouchersService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.vouchersService.findAll(clientId, query);
    }

    @Get(':id')
    async findOne(@Param('id', ParseIntPipe) id: number, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.vouchersService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.vouchersService.findOne(id, clientId);
    }

    @Patch(':id')
    async update(
        @Param('id', ParseIntPipe) id: number,
        @Body() body: any,
        @Request() req: RequestX
    ) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.vouchersService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const validatedData = UpdateVoucherDto.parse(body);

        return this.vouchersService.update(id, clientId, validatedData, Number.parseInt(superAdminId));
    }

    @Delete(':id')
    async delete(@Param('id', ParseIntPipe) id: number, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.vouchersService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.vouchersService.delete(id, clientId);
    }
}
