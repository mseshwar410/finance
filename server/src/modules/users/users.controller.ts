import {
    BadRequestException,
    Body,
    Controller,
    Delete,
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
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    @Get()
    async findAll(@Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.usersService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        if (user.role !== 'admin' && user.role !== 'super_admin') {
            return this.usersService.findSelf(Number.parseInt(superAdminId));
        }

        return this.usersService.findAll(clientId);
    }

    @HttpCode(201)
    @Post()
    async create(@Body() body: any, @Request() req: RequestX) {
        const user = req.user as any;
        const superAdminId = user.sub || user.id;

        const clientId = await this.usersService.getClientIdBySuperAdmin(Number.parseInt(superAdminId));
        if (!clientId) {
            throw new BadRequestException('Client organization not found for this user');
        }

        return this.usersService.create(clientId, body);
    }

    @Patch(':id/password')
    async changePassword(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
        if (!body.password) {
            throw new BadRequestException('Password is required');
        }
        return this.usersService.changePassword(id, body);
    }

    @Patch(':id/role')
    async updateRole(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
        return this.usersService.updateRole(id, body);
    }

    @Patch(':id/status')
    async toggleStatus(@Param('id', ParseIntPipe) id: number, @Body('status') status: 'ACTIVE' | 'INACTIVE') {
        if (!status || (status !== 'ACTIVE' && status !== 'INACTIVE')) {
            throw new BadRequestException('Invalid status');
        }
        return this.usersService.toggleStatus(id, status);
    }

    @Delete(':id')
    async deleteUser(@Param('id', ParseIntPipe) id: number) {
        return this.usersService.deleteUser(id);
    }
}
