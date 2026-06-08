import {
    BadRequestException,
    Body,
    Controller,
    Get,
    HttpCode,
    Post,
    Request,
    UseGuards
} from '@nestjs/common';
import { RequestX } from '~/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { LinesService } from './lines.service';
import { CreateLineDto } from './dto/create-line.dto';

@Controller('lines')
@UseGuards(JwtAuthGuard)
export class LinesController {
    constructor(private readonly linesService: LinesService) { }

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
    async findAll(@Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.linesService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.linesService.findAll(clientId);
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
}
