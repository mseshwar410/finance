import { BadRequestException, Body, Controller, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Put, Query, Request, UseGuards } from '@nestjs/common';
import { RequestX } from '~/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateLineDto } from './dto/create-line.dto';
import { UpdateLineSettingsDto } from './dto/update-line-settings.dto';
import { LinesService } from './lines.service';

@Controller('lines')
@UseGuards(JwtAuthGuard)
export class LinesController {
    constructor(private readonly linesService: LinesService) {}

    @Get('next-number')
    async getNextLineNumber(@Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.linesService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const nextLineNumber = await this.linesService.getNextLineNumber(clientId);
        return { nextLineNumber };
    }

    @Get()
    async findAll(@Request() req: RequestX, @Query('status') status?: string) {
        const user = req.user as any;
        const superAdminId = user?.sub || user?.id;

        const clientId = user?.clientId || await this.linesService.getClientIdBySuperAdmin(Number.parseInt(String(superAdminId || ''), 10));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.linesService.findAll(clientId, status);
    }

    @Get(':lineNumber')
    async findOne(@Param('lineNumber', ParseIntPipe) lineNumber: number, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.linesService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.linesService.findOne(clientId, lineNumber);
    }

    @HttpCode(201)
    @Post()
    async create(@Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.linesService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        // Validate the input using Zod DTO
        const validatedData = CreateLineDto.parse({
            ...body,
            clientId
        });

        return this.linesService.create(clientId, validatedData, Number.parseInt(superAdminId));
    }

    @Patch(':lineNumber/settings')
    async updateSettings(
        @Param('lineNumber', ParseIntPipe) lineNumber: number,
        @Body() body: any,
        @Request() req: RequestX
    ) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.linesService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        const validatedData = UpdateLineSettingsDto.parse(body);
        return this.linesService.updateSettings(clientId, lineNumber, validatedData, Number.parseInt(superAdminId));
    }
}
