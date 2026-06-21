import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) {}

    async getClientIdBySuperAdmin(superAdminId: number): Promise<number | null> {
        const user = await this.prisma.superAdmin.findUnique({
            where: { id: superAdminId }
        });
        if (user?.clientId) {
            return user.clientId;
        }
        const client = await this.prisma.client.findFirst({
            where: { superAdminId }
        });
        return client ? client.id : null;
    }

    async findAll(clientId: number) {
        return this.prisma.superAdmin.findMany({
            where: { clientId },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                status: true,
                roleId: true,
                clientId: true,
                createdAt: true,
                role: {
                    select: {
                        id: true,
                        name: true,
                        code: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
    }

    async findSelf(userId: number) {
        const user = await this.prisma.superAdmin.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                status: true,
                roleId: true,
                clientId: true,
                createdAt: true,
                role: {
                    select: {
                        id: true,
                        name: true,
                        code: true
                    }
                }
            }
        });
        return user ? [user] : [];
    }

    async create(clientId: number, data: any) {
        const { name, email, phone, password, roleId } = data;

        // Check if user already exists
        const existingUser = await this.prisma.superAdmin.findFirst({
            where: {
                OR: [{ email }, { phone }]
            }
        });

        if (existingUser) {
            throw new BadRequestException('User already exists with this email or phone number');
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Validate role exists
        if (roleId) {
            const role = await this.prisma.role.findUnique({
                where: { id: roleId }
            });
            if (!role) {
                throw new NotFoundException('Role not found');
            }
        }

        return this.prisma.superAdmin.create({
            data: {
                name,
                email,
                phone,
                password: hashedPassword,
                roleId: roleId || null,
                clientId: clientId,
                status: 'ACTIVE'
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                status: true,
                roleId: true,
                clientId: true,
                createdAt: true,
                role: {
                    select: {
                        id: true,
                        name: true,
                        code: true
                    }
                }
            }
        });
    }

    async changePassword(userId: number, data: any) {
        const { password } = data;
        const hashedPassword = await bcrypt.hash(password, 10);
        return this.prisma.superAdmin.update({
            where: { id: userId },
            data: { password: hashedPassword },
            select: {
                id: true,
                name: true,
                email: true
            }
        });
    }

    async updateRole(userId: number, data: any, requestingUser: any) {
        const targetUser = await this.prisma.superAdmin.findUnique({
            where: { id: userId },
            include: { role: true }
        });

        if (!targetUser) {
            throw new NotFoundException('User not found');
        }

        // Restrict changing own role
        const reqUserId = requestingUser.sub || requestingUser.id;
        if (targetUser.id === reqUserId) {
            throw new BadRequestException('You cannot change your own role.');
        }

        // Restrict ADMIN from changing another ADMIN's role
        const isRequestingAdmin = requestingUser.role === 'admin';
        const isTargetAdmin = targetUser.role?.code === 'ADMIN';

        if (isRequestingAdmin && isTargetAdmin) {
            throw new BadRequestException('Admins cannot change the role of other Admin accounts.');
        }

        const { roleId } = data;
        if (roleId) {
            const role = await this.prisma.role.findUnique({
                where: { id: roleId }
            });
            if (!role) {
                throw new NotFoundException('Role not found');
            }
        }
        return this.prisma.superAdmin.update({
            where: { id: userId },
            data: { roleId: roleId || null },
            select: {
                id: true,
                name: true,
                roleId: true
            }
        });
    }

    async toggleStatus(userId: number, status: 'ACTIVE' | 'INACTIVE', requestingUser: any) {
        const targetUser = await this.prisma.superAdmin.findUnique({
            where: { id: userId },
            include: { role: true }
        });

        if (!targetUser) {
            throw new NotFoundException('User not found');
        }

        // Restrict changing own status
        const reqUserId = requestingUser.sub || requestingUser.id;
        if (targetUser.id === reqUserId) {
            throw new BadRequestException('You cannot change your own status.');
        }

        // Restrict ADMIN from changing another ADMIN's status
        const isRequestingAdmin = requestingUser.role === 'admin';
        const isTargetAdmin = targetUser.role?.code === 'ADMIN';

        if (isRequestingAdmin && isTargetAdmin) {
            throw new BadRequestException('Admins cannot change the status of other Admin accounts.');
        }

        return this.prisma.superAdmin.update({
            where: { id: userId },
            data: { status },
            select: {
                id: true,
                name: true,
                status: true
            }
        });
    }

    async deleteUser(userId: number, requestingUser: any) {
        throw new BadRequestException('Users cannot be deleted once created.');
    }
}
