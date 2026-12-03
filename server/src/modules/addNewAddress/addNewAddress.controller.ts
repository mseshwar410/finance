import {
    BadRequestException,
    Body,
    Controller,
    Get,
    HttpCode,
    Param,
    Patch,
    Post,
    Put,
    Request,
    UseGuards
} from '@nestjs/common';
import { z } from 'zod';
import { RequestX } from '~/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AddNewAddressService } from './addNewAddress.service';
import { CreateAddressDto } from './dto/create-address.dto';

@Controller('addresses')
@UseGuards(JwtAuthGuard)
export class AddNewAddressController {
    constructor(private readonly addNewAddressService: AddNewAddressService) { }

    @Get('areas')
    async getStoredAreas(@Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;
        const clientId = await this.addNewAddressService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }
        return this.addNewAddressService.getStoredAreas(clientId);
    }

    @Get('line-areas')
    async getLineAreas(@Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;
        const clientId = await this.addNewAddressService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }
        return this.addNewAddressService.getLineAreas(clientId);
    }

    @HttpCode(201)
    @Post('line-areas')
    async createLineArea(@Body() body: { name: string; lineNumber?: number | null }, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;
        const clientId = await this.addNewAddressService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }
        return this.addNewAddressService.createLineArea(clientId, body?.name, body?.lineNumber);
    }

    @Patch('line-areas/:id/toggle')
    async toggleLineArea(@Param('id') id: string, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;
        const clientId = await this.addNewAddressService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }
        const parsedId = Number.parseInt(id, 10);
        if (isNaN(parsedId)) {
            throw new BadRequestException('Invalid area ID');
        }
        return this.addNewAddressService.toggleLineArea(clientId, parsedId);
    }

    @HttpCode(201)
    @Post()
    async create(@Body() createAddressDto: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        // Find the correct clientId associated with this superAdmin
        const clientId = await this.addNewAddressService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));

        // Sanitize the inputs (convert empty strings to null to satisfy optional/nullable regex validations)
        const sanitizedDto = { ...createAddressDto };
        for (const key in sanitizedDto) {
            if (sanitizedDto[key] === '') {
                sanitizedDto[key] = null;
            }
        }

        // Safely parse credit limit
        let creditLimit: number | null | undefined = undefined;
        if (sanitizedDto.creditLimit !== undefined && sanitizedDto.creditLimit !== null) {
            const parsed = Number.parseFloat(sanitizedDto.creditLimit);
            if (!isNaN(parsed)) {
                creditLimit = parsed;
            } else {
                creditLimit = null;
            }
        }

        try {
            // Validate the input using Zod DTO
            const validatedData = CreateAddressDto.parse({
                ...sanitizedDto,
                clientId: clientId ? Number.parseInt(clientId as any) : null,
                creditLimit
            });

            return await this.addNewAddressService.create(validatedData, Number.parseInt(superAdminId));
        } catch (err) {
            if (err instanceof z.ZodError) {
                const firstIssue = err.issues[0];
                const path = firstIssue?.path?.join('.') || 'field';
                throw new BadRequestException(`${firstIssue.message} (at ${path})`);
            }
            throw err;
        }
    }

    @Get()
    async findAll(@Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.addNewAddressService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }
        return this.addNewAddressService.findAll(clientId);
    }

    @Get(':id')
    async findOne(@Param('id') id: string, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;
        const clientId = await this.addNewAddressService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }
        return this.addNewAddressService.findOne(id, clientId);
    }

    @Put(':id')
    async update(@Param('id') id: string, @Body() updateAddressDto: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.addNewAddressService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));

        const sanitizedDto = { ...updateAddressDto };
        for (const key in sanitizedDto) {
            if (sanitizedDto[key] === '') {
                sanitizedDto[key] = null;
            }
        }

        let creditLimit: number | null | undefined = undefined;
        if (sanitizedDto.creditLimit !== undefined && sanitizedDto.creditLimit !== null) {
            const parsed = Number.parseFloat(sanitizedDto.creditLimit);
            if (!isNaN(parsed)) {
                creditLimit = parsed;
            } else {
                creditLimit = null;
            }
        }

        try {
            const validatedData = CreateAddressDto.parse({
                ...sanitizedDto,
                clientId: clientId ? Number.parseInt(clientId as any) : null,
                creditLimit
            });

            return await this.addNewAddressService.update(id, validatedData, Number.parseInt(superAdminId));
        } catch (err) {
            if (err instanceof z.ZodError) {
                const firstIssue = err.issues[0];
                const path = firstIssue?.path?.join('.') || 'field';
                throw new BadRequestException(`${firstIssue.message} (at ${path})`);
            }
            throw err;
        }
    }

    @Patch(':id/gps')
    async updateGps(@Param('id') id: string, @Body() body: { address: string }, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;
        if (!body.address || typeof body.address !== 'string') {
            throw new BadRequestException('Address string is required');
        }
        const clientId = await this.addNewAddressService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }
        return await this.addNewAddressService.updateGps(id, body.address, Number.parseInt(superAdminId), clientId);
    }

    @Patch(':id/credit-limit')
    async updateCreditLimit(@Param('id') id: string, @Body() body: { creditLimit: number | string }, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;
        const parsedLimit = typeof body.creditLimit === 'string' ? Number.parseFloat(body.creditLimit) : body.creditLimit;
        if (parsedLimit === undefined || parsedLimit === null || isNaN(parsedLimit) || parsedLimit < 0) {
            throw new BadRequestException('A valid non-negative credit limit is required');
        }
        return await this.addNewAddressService.updateCreditLimit(id, parsedLimit, Number.parseInt(superAdminId));
    }
}
