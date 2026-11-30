import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Status } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { appConfig } from '~/configs';
import { PrismaService } from '../database/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';

@Injectable()
export class ClientsService {
    constructor(
        private readonly prisma: PrismaService,
        @Inject(appConfig.auth.basicJWT.name) private readonly jwtService: JwtService
    ) {}

    async create(createClientDto: CreateClientDto) {
        const { superAdminId, email, uniqueCode, ...clientData } = createClientDto;

        // Check if super admin exists
        const superAdmin = await this.prisma.superAdmin.findUnique({
            where: { id: superAdminId }
        });

        if (!superAdmin) {
            throw new NotFoundException('Super admin not found');
        }

        // Check if email is already taken in Client
        const existingClientByEmail = await this.prisma.client.findUnique({
            where: { email }
        });

        if (existingClientByEmail) {
            throw new ConflictException('Email is already registered as a client');
        }

        // Check if email is already taken in SuperAdmin (user)
        const existingUserByEmail = await this.prisma.superAdmin.findUnique({
            where: { email }
        });

        if (existingUserByEmail) {
            throw new ConflictException('Email is already registered as a user');
        }

        // Check if unique code is already taken
        const existingClientByCode = await this.prisma.client.findUnique({
            where: { uniqueCode }
        });

        if (existingClientByCode) {
            throw new ConflictException('Unique code is already taken');
        }

        // Look up the ADMIN role to associate with this new client admin user
        const adminRole = await this.prisma.role.findUnique({
            where: { code: 'ADMIN' }
        });

        // Hash a default password
        const hashedPassword = await bcrypt.hash('Welcome@123', 10);

        // Create the client's admin user
        const clientAdmin = await this.prisma.superAdmin.create({
            data: {
                name: clientData.name,
                email,
                phone: clientData.phone,
                password: hashedPassword,
                roleId: adminRole?.id || null
            }
        });

        // Create the client
        const client = await this.prisma.client.create({
            data: {
                name: clientData.name,
                email,
                phone: clientData.phone,
                uniqueCode: uniqueCode.toUpperCase(),
                superAdminId: clientAdmin.id
            },
            include: {
                superAdmin: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        return {
            id: client.id,
            name: client.name,
            email: client.email,
            phone: client.phone,
            uniqueCode: client.uniqueCode,
            status: client.status,
            createdAt: client.createdAt,
            superAdmin: client.superAdmin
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
                        email: true
                    }
                },
                _count: {
                    select: {
                        customers: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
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
            superAdmin: client.superAdmin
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
                        email: true
                    }
                },
                _count: {
                    select: {
                        customers: true
                    }
                }
            }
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
            superAdmin: client.superAdmin
        };
    }

    async updateStatus(id: number, status: Status) {
        const client = await this.prisma.client.findUnique({
            where: { id }
        });

        if (!client) {
            throw new NotFoundException('Client not found');
        }

        return this.prisma.client.update({
            where: { id },
            data: { status }
        });
    }

    async impersonate(id: number) {
        const client = await this.prisma.client.findUnique({
            where: { id },
            include: {
                superAdmin: true
            }
        });

        if (!client) {
            throw new NotFoundException('Client not found');
        }

        const clientAdmin = client.superAdmin;
        if (!clientAdmin) {
            throw new NotFoundException('Client admin not found');
        }

        // Generate token representing the client admin, but with impersonation flags
        const payload = {
            sub: clientAdmin.id,
            email: clientAdmin.email,
            role: 'admin',
            clientId: client.id,
            clientName: client.name,
            isImpersonated: true
        };

        const accessToken = this.jwtService.sign(payload, { expiresIn: '24h' });

        return {
            accessToken
        };
    }

    async getStats() {
        const totalClients = await this.prisma.client.count();
        const activeClients = await this.prisma.client.count({
            where: { status: 'ACTIVE' }
        });
        const inactiveClients = await this.prisma.client.count({
            where: { status: 'INACTIVE' }
        });

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const newClients = await this.prisma.client.count({
            where: {
                createdAt: {
                    gte: thirtyDaysAgo
                }
            }
        });

        const previousClients = totalClients - newClients;
        const growthRate =
            previousClients > 0 ? Math.round((newClients / previousClients) * 100) : newClients > 0 ? 100 : 0;

        return {
            totalAdmins: totalClients,
            activeAdmins: activeClients,
            totalOrganizations: totalClients,
            growthRate
        };
    }
}
