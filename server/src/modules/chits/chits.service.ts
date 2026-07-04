import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateChitDto, UpdateChitDto } from './dto/create-chit.dto';
import { CreateChitEntryDto } from './dto/create-chit-entry.dto';

@Injectable()
export class ChitsService {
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

    private normalizeDate(dateStr: string): Date {
        const parsedDate = new Date(dateStr);
        if (isNaN(parsedDate.getTime())) {
            throw new BadRequestException('Invalid date format');
        }
        return parsedDate;
    }

    async create(userId: number, data: CreateChitDto) {
        const parsedDate = this.normalizeDate(data.chitOpenDate);

        // Fetch organization client ID for the user
        const user = await this.prisma.superAdmin.findUnique({
            where: { id: userId }
        });
        const orgId = user?.clientId;
        if (!orgId) {
            throw new BadRequestException('User does not belong to any organization');
        }

        // Check if customer exists in the user's organization
        const customer = await this.prisma.customer.findFirst({
            where: { clientId: orgId, customerCode: data.chitNameCustId }
        });
        if (!customer) {
            throw new BadRequestException(`Customer with code ${data.chitNameCustId} does not exist`);
        }

        // Create the Chit, storing orgId and createdOrgUserId
        const chit = await this.prisma.chit.create({
            data: {
                orgId,
                createdOrgUserId: userId,
                lineNo: data.lineNo,
                chitNameCustId: data.chitNameCustId,
                chitAmount: data.chitAmount,
                totalDue: data.totalDue,
                commissionAmount: data.commissionAmount,
                chitOpenDate: parsedDate,
                isCompleted: data.isCompleted ?? false
            }
        });

        return {
            statusCode: 201,
            message: 'Chit created successfully',
            data: {
                ...chit,
                customerName: customer.name
            }
        };
    }

    async findAll(userId: number, filters?: { isCompleted?: boolean; lineNo?: string }) {
        // Fetch organization client ID for the user
        const user = await this.prisma.superAdmin.findUnique({
            where: { id: userId }
        });
        const orgId = user?.clientId;
        if (!orgId) {
            return {
                statusCode: 200,
                data: []
            };
        }

        const whereClause: any = { orgId };

        if (filters?.isCompleted !== undefined) {
            whereClause.isCompleted = filters.isCompleted;
        }

        if (filters?.lineNo !== undefined) {
            whereClause.lineNo = filters.lineNo;
        }

        // Fetch chits of the same organization
        const chits = await this.prisma.chit.findMany({
            where: whereClause,
            orderBy: { createdAt: 'desc' },
            include: {
                _count: {
                    select: { entries: true }
                }
            }
        });

        // Resolve customerName dynamically
        const customerCodes = Array.from(new Set(chits.map(c => c.chitNameCustId)));
        const customers = await this.prisma.customer.findMany({
            where: {
                clientId: orgId,
                customerCode: { in: customerCodes }
            },
            select: {
                customerCode: true,
                name: true
            }
        });
        const customerMap = new Map(customers.map(c => [c.customerCode, c.name]));
        const chitsWithCustomerName = chits.map(c => ({
            ...c,
            customerName: customerMap.get(c.chitNameCustId) || '',
            paidDues: c._count?.entries || 0
        }));

        return {
            statusCode: 200,
            data: chitsWithCustomerName
        };
    }

    async findOne(id: number, userId: number) {
        // Fetch organization client ID for the user
        const user = await this.prisma.superAdmin.findUnique({
            where: { id: userId }
        });
        const orgId = user?.clientId;
        if (!orgId) {
            throw new NotFoundException(`Chit with ID ${id} not found`);
        }

        // Find chit in the user's organization
        const chit = await this.prisma.chit.findFirst({
            where: { id, orgId }
        });

        if (!chit) {
            throw new NotFoundException(`Chit with ID ${id} not found`);
        }

        const customer = await this.prisma.customer.findFirst({
            where: {
                clientId: orgId,
                customerCode: chit.chitNameCustId
            },
            select: {
                name: true
            }
        });

        return {
            statusCode: 200,
            data: {
                ...chit,
                customerName: customer?.name || ''
            }
        };
    }

    async update(id: number, userId: number, data: UpdateChitDto) {
        // Fetch organization client ID for the user
        const user = await this.prisma.superAdmin.findUnique({
            where: { id: userId }
        });
        const orgId = user?.clientId;
        if (!orgId) {
            throw new NotFoundException(`Chit with ID ${id} not found`);
        }

        // Find chit in the user's organization
        const chit = await this.prisma.chit.findFirst({
            where: { id, orgId }
        });

        if (!chit) {
            throw new NotFoundException(`Chit with ID ${id} not found`);
        }

        const updateData: any = { ...data };
        if (data.chitOpenDate) {
            updateData.chitOpenDate = this.normalizeDate(data.chitOpenDate);
        }

        let customerName = '';
        const targetCode = data.chitNameCustId || chit.chitNameCustId;
        const customer = await this.prisma.customer.findFirst({
            where: { clientId: orgId, customerCode: targetCode }
        });
        if (!customer) {
            throw new BadRequestException(`Customer with code ${targetCode} does not exist`);
        }
        customerName = customer.name;

        const updatedChit = await this.prisma.chit.update({
            where: { id },
            data: updateData
        });

        return {
            statusCode: 200,
            message: 'Chit updated successfully',
            data: {
                ...updatedChit,
                customerName
            }
        };
    }

    async createEntry(userId: number, data: CreateChitEntryDto) {
        const parsedDate = this.normalizeDate(data.paidDate);

        const user = await this.prisma.superAdmin.findUnique({
            where: { id: userId }
        });
        const orgId = user?.clientId;
        if (!orgId) {
            throw new BadRequestException('User does not belong to any organization');
        }

        const chit = await this.prisma.chit.findFirst({
            where: { id: data.chitId, orgId }
        });
        if (!chit) {
            throw new NotFoundException(`Chit with ID ${data.chitId} not found`);
        }

        if (data.dueNo > chit.totalDue) {
            throw new BadRequestException(`Due No (${data.dueNo}) cannot exceed total due count (${chit.totalDue})`);
        }

        const maxAllowedDue = chit.totalDue > 0 ? Math.round(chit.chitAmount / chit.totalDue) : 0;
        if (maxAllowedDue > 0 && data.dueAmount > maxAllowedDue) {
            throw new BadRequestException(
                `Due Amount cannot exceed ₹${maxAllowedDue.toLocaleString('en-IN')} (Total Amt / Total Due)`
            );
        }

        const existingEntry = await this.prisma.chitEntry.findUnique({
            where: {
                chitId_dueNo: {
                    chitId: data.chitId,
                    dueNo: data.dueNo
                }
            }
        });
        if (existingEntry) {
            throw new BadRequestException(`Entry for Due No ${data.dueNo} already exists for this chit`);
        }

        const entry = await this.prisma.chitEntry.create({
            data: {
                chitId: data.chitId,
                createdOrgUserId: userId,
                dueNo: data.dueNo,
                paidDate: parsedDate,
                dueAmount: data.dueAmount,
                kaseerAmount: data.kaseerAmount ?? 0,
                netAmount: data.netAmount ?? 0,
                riPercent: data.riPercent ?? 0,
                picked: data.picked ?? false,
                narration: data.narration
            }
        });

        if (data.dueNo === chit.totalDue) {
            await this.prisma.chit.update({
                where: { id: chit.id },
                data: { isCompleted: true }
            });
        }

        return {
            statusCode: 201,
            message: 'Chit Entry created successfully',
            data: entry
        };
    }

    async getNextDueNo(userId: number, chitId: number) {
        const user = await this.prisma.superAdmin.findUnique({
            where: { id: userId }
        });
        const orgId = user?.clientId;
        if (!orgId) {
            throw new BadRequestException('User does not belong to any organization');
        }

        const chit = await this.prisma.chit.findFirst({
            where: { id: chitId, orgId }
        });
        if (!chit) {
            throw new NotFoundException(`Chit with ID ${chitId} not found`);
        }

        const highestEntry = await this.prisma.chitEntry.findFirst({
            where: { chitId },
            orderBy: { dueNo: 'desc' }
        });

        const nextDueNo = (highestEntry?.dueNo || 0) + 1;

        const pickedEntry = await this.prisma.chitEntry.findFirst({
            where: { chitId, picked: true },
            select: { dueNo: true }
        });

        return {
            statusCode: 200,
            data: {
                chitId,
                nextDueNo,
                totalDue: chit.totalDue,
                isCompleted: nextDueNo > chit.totalDue,
                isPicked: !!pickedEntry,
                pickedDueNo: pickedEntry?.dueNo || null
            }
        };
    }

    async getEntriesByChit(userId: number, chitId: number) {
        const user = await this.prisma.superAdmin.findUnique({
            where: { id: userId }
        });
        const orgId = user?.clientId;
        if (!orgId) {
            throw new BadRequestException('User does not belong to any organization');
        }

        const chit = await this.prisma.chit.findFirst({
            where: { id: chitId, orgId }
        });
        if (!chit) {
            throw new NotFoundException(`Chit with ID ${chitId} not found`);
        }

        const entries = await this.prisma.chitEntry.findMany({
            where: { chitId },
            orderBy: { dueNo: 'asc' }
        });

        return {
            statusCode: 200,
            data: entries
        };
    }
}

