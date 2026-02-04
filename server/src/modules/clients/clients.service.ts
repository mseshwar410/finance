import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createClientDto: CreateClientDto) {
    const { superAdminId, email, uniqueCode, ...clientData } = createClientDto;

    // Check if super admin exists
    const superAdmin = await this.prisma.superAdmin.findUnique({
      where: { id: superAdminId },
    });

    if (!superAdmin) {
      throw new NotFoundException('Super admin not found');
    }

    // Check if email is already taken
    const existingClientByEmail = await this.prisma.client.findUnique({
      where: { email },
    });

    if (existingClientByEmail) {
      throw new ConflictException('Email is already registered');
    }

    // Check if unique code is already taken
    const existingClientByCode = await this.prisma.client.findUnique({
      where: { uniqueCode },
    });

    if (existingClientByCode) {
      throw new ConflictException('Unique code is already taken');
    }

    // Create the client
    const client = await this.prisma.client.create({
      data: {
        name: clientData.name,
        email,
        phone: clientData.phone,
        uniqueCode: uniqueCode.toUpperCase(),
        superAdminId,
      },
      include: {
        superAdmin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return {
      id: client.id,
      name: client.name,
      email: client.email,
      phone: client.phone,
      uniqueCode: client.uniqueCode,
      status: client.status,
      createdAt: client.createdAt,
      superAdmin: client.superAdmin,
    };
  }

  async findAll(superAdminId?: number) {
    const where = superAdminId ? { superAdminId } : {};

    const clients = await this.prisma.client.findMany({
      where,
      include: {
        superAdmin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            customers: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return clients.map(client => ({
      id: client.id,
      name: client.name,
      email: client.email,
      phone: client.phone,
      uniqueCode: client.uniqueCode,
      status: client.status,
      totalUsers: client._count.customers,
      totalCollections: 0, // This would need to be calculated from transactions
      createdAt: client.createdAt,
      superAdmin: client.superAdmin,
    }));
  }

  async findOne(id: number) {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: {
        superAdmin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            customers: true,
          },
        },
      },
    });

    if (!client) {
      throw new NotFoundException('Client not found');
    }

    return {
      id: client.id,
      name: client.name,
      email: client.email,
      phone: client.phone,
      uniqueCode: client.uniqueCode,
      status: client.status,
      totalUsers: client._count.customers,
      totalCollections: 0, // This would need to be calculated from transactions
      createdAt: client.createdAt,
      updatedAt: client.updatedAt,
      superAdmin: client.superAdmin,
    };
  }
}
