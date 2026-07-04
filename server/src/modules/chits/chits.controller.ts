import {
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
    UseGuards
} from '@nestjs/common';
import { RequestX } from '~/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateChitDto, UpdateChitDto } from './dto/create-chit.dto';
import { CreateChitEntryDto } from './dto/create-chit-entry.dto';
import { ChitsService } from './chits.service';

@Controller('chits')
@UseGuards(JwtAuthGuard)
export class ChitsController {
    constructor(private readonly chitsService: ChitsService) {}

    @Post('entries')
    @HttpCode(201)
    async createEntry(@Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const userId = Number.parseInt(user.sub || user.id);

        const validatedData = CreateChitEntryDto.parse(body);

        return this.chitsService.createEntry(userId, validatedData);
    }

    @Get(':id/next-due')
    async getNextDueNo(@Param('id', ParseIntPipe) id: number, @Request() req: RequestX) {
        const user = req.user as any;
        const userId = Number.parseInt(user.sub || user.id);

        return this.chitsService.getNextDueNo(userId, id);
    }

    @Get(':id/entries')
    async getEntriesByChit(@Param('id', ParseIntPipe) id: number, @Request() req: RequestX) {
        const user = req.user as any;
        const userId = Number.parseInt(user.sub || user.id);

        return this.chitsService.getEntriesByChit(userId, id);
    }

    @Post()
    @HttpCode(201)
    async create(@Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const userId = Number.parseInt(user.sub || user.id);

        // Validate using Zod
        const validatedData = CreateChitDto.parse(body);

        return this.chitsService.create(userId, validatedData);
    }

    @Get()
    async findAll(
        @Query('isCompleted') isCompleted?: string,
        @Query('lineNo') lineNo?: string,
        @Request() req?: RequestX
    ) {
        const user = req.user as any;
        const userId = Number.parseInt(user.sub || user.id);

        return this.chitsService.findAll(userId, {
            isCompleted: isCompleted === 'true' ? true : isCompleted === 'false' ? false : undefined,
            lineNo: lineNo && lineNo !== 'all' ? lineNo : undefined
        });
    }

    @Get(':id')
    async findOne(@Param('id', ParseIntPipe) id: number, @Request() req: RequestX) {
        const user = req.user as any;
        const userId = Number.parseInt(user.sub || user.id);

        return this.chitsService.findOne(id, userId);
    }

    @Patch(':id')
    async update(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const userId = Number.parseInt(user.sub || user.id);

        const validatedData = UpdateChitDto.parse(body);

        return this.chitsService.update(id, userId, validatedData);
    }
}

