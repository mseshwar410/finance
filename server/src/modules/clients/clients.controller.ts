import { Controller, Post, Body, Get, Param, ParseIntPipe, HttpCode, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/apply-roles.decorator';
import { RequestX } from '~/common';
import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';

@Controller('clients')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(['super_admin'])
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @HttpCode(201)
  @Post()
  async create(@Body() createClientDto: any, @Request() req: RequestX) {
    // Get super admin ID from JWT token
    const user = req.user as any;
    const superAdminId = user.sub || user.id;

    // Validate the input using Zod and add superAdminId
    const validatedData = CreateClientDto.parse({
      ...createClientDto,
      superAdminId: parseInt(superAdminId)
    });
    return this.clientsService.create(validatedData);
  }

  @Get()
  async findAll() {
    return this.clientsService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clientsService.findOne(id);
  }
}
