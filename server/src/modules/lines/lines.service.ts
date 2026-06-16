import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateLineDto } from './dto/create-line.dto';

@Injectable()
export class LinesService {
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
        return client ? client.id : null ;
    }

    async getNextLineNumber(clientId: number): Promise<number> {
        const lastLine = await this.prisma.line.findFirst({
            where: { clientId },
            orderBy: { lineNumber: 'desc' }
        });
        return lastLine ? lastLine.lineNumber + 1 : 1;
    }

    async findAll(clientId: number) {
        return this.prisma.line.findMany({
            where: { clientId },
            orderBy: { lineNumber: 'asc' }
        });
    }

    async create(clientId: number, data: CreateLineDto, superAdminId?: number) {
        // Calculate the next line number dynamically if not specified or to prevent conflicts
        const nextLineNumber = await this.getNextLineNumber(clientId);

        return this.prisma.line.create({
            data: {
                clientId,
                lineNumber: nextLineNumber,
                lineName: data.lineName,
                lineOpenDate: new Date(data.lineOpenDate),
                lineType: data.lineType,
                lineEntryType: data.lineEntryType,
                thittamType: data.thittamType,
                weeklyDay: data.weeklyDay || null,
                createdBy: superAdminId ?? null,
                updatedBy: superAdminId ?? null
            }
        });
    }
}
