import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateLineDto } from './dto/create-line.dto';
import { UpdateLineSettingsDto } from './dto/update-line-settings.dto';

@Injectable()
export class LinesService {
    constructor(private readonly prisma: PrismaService) {}

    async getClientIdBySuperAdmin(superAdminId: number): Promise<number | null> {
        if (!superAdminId || Number.isNaN(superAdminId)) {
            return null;
        }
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

    async getNextLineNumber(clientId: number): Promise<number> {
        const lastLine = await this.prisma.line.findFirst({
            where: { clientId },
            orderBy: { lineNumber: 'desc' }
        });
        return lastLine ? lastLine.lineNumber + 1 : 1;
    }

    async findAll(clientId: number, status?: string) {
        const where: any = { clientId };
        if (status) {
            where.status = status;
        }
        return this.prisma.line.findMany({
            where,
            orderBy: { lineNumber: 'asc' }
        });
    }

    async findOne(clientId: number, lineNumber: number) {
        const line = await this.prisma.line.findUnique({
            where: {
                clientId_lineNumber: {
                    clientId,
                    lineNumber
                }
            }
        });
        if (!line) {
            throw new NotFoundException(`Line #${lineNumber} not found`);
        }
        return line;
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
                interestPerHundred: data.interestPerHundred ?? 0,
                processingFee: data.processingFee ?? 0,
                noOfDues: data.noOfDues ?? 100,
                overdueDays: data.overdueDays ?? 100,
                status: data.status || 'ACTIVE',
                createdBy: superAdminId ?? null,
                updatedBy: superAdminId ?? null
            }
        });
    }

    async updateSettings(clientId: number, lineNumber: number, data: UpdateLineSettingsDto, superAdminId?: number) {
        const existingLine = await this.prisma.line.findUnique({
            where: {
                clientId_lineNumber: {
                    clientId,
                    lineNumber
                }
            }
        });

        if (!existingLine) {
            throw new NotFoundException(`Line #${lineNumber} not found`);
        }

        const updateData: any = {
            updatedBy: superAdminId ?? null
        };

        if (data.interestPerHundred !== undefined) updateData.interestPerHundred = data.interestPerHundred;
        if (data.processingFee !== undefined) updateData.processingFee = data.processingFee;
        if (data.noOfDues !== undefined) updateData.noOfDues = data.noOfDues;
        if (data.overdueDays !== undefined) updateData.overdueDays = data.overdueDays;
        if (data.status !== undefined) updateData.status = data.status;

        return this.prisma.line.update({
            where: {
                clientId_lineNumber: {
                    clientId,
                    lineNumber
                }
            },
            data: updateData
        });
    }
}
