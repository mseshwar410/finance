import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class CashInHandService {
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
        const clean = dateStr.trim();
        const parts = clean.split('-');
        let parsedDate: Date;

        if (parts.length === 3) {
            const part1 = Number.parseInt(parts[0], 10);
            const part2 = Number.parseInt(parts[1], 10);
            const part3 = Number.parseInt(parts[2], 10);

            if (parts[0].length === 4) {
                // YYYY-MM-DD
                parsedDate = new Date(Date.UTC(part1, part2 - 1, part3));
            } else {
                // DD-MM-YYYY
                parsedDate = new Date(Date.UTC(part3, part2 - 1, part1));
            }
        } else {
            const temp = new Date(clean);
            if (isNaN(temp.getTime())) {
                throw new BadRequestException('Invalid date format');
            }
            parsedDate = new Date(Date.UTC(temp.getFullYear(), temp.getMonth(), temp.getDate()));
        }

        if (isNaN(parsedDate.getTime())) {
            throw new BadRequestException('Invalid date format');
        }

        return parsedDate;
    }

    async getEntry(clientId: number, lineNumber: number, dateStr: string) {
        const parsedDate = this.normalizeDate(dateStr);
        const record = await this.prisma.cashInHand.findUnique({
            where: {
                clientId_lineNumber_date: {
                    clientId,
                    lineNumber,
                    date: parsedDate
                }
            }
        });
        return record;
    }

    async upsertEntry(clientId: number, data: any, superAdminId?: number) {
        const parsedDate = this.normalizeDate(data.date);
        const lineNumber = Number.parseInt(data.lineNumber, 10);

        const counts = {
            c2000: Number.parseInt(data.c2000 ?? '0', 10) || 0,
            c500: Number.parseInt(data.c500 ?? '0', 10) || 0,
            c200: Number.parseInt(data.c200 ?? '0', 10) || 0,
            c100: Number.parseInt(data.c100 ?? '0', 10) || 0,
            c50: Number.parseInt(data.c50 ?? '0', 10) || 0,
            c20: Number.parseInt(data.c20 ?? '0', 10) || 0,
            c10: Number.parseInt(data.c10 ?? '0', 10) || 0,
            c1: Number.parseInt(data.c1 ?? '0', 10) || 0,
            bankAmount: Number.parseFloat(data.bankAmount ?? '0') || 0
        };

        const totalAmount =
            counts.c2000 * 2000 +
            counts.c500 * 500 +
            counts.c200 * 200 +
            counts.c100 * 100 +
            counts.c50 * 50 +
            counts.c20 * 20 +
            counts.c10 * 10 +
            counts.c1 * 1 +
            counts.bankAmount;

        const countsAndTotal = {
            ...counts,
            totalAmount
        };

        const existing = await this.prisma.cashInHand.findUnique({
            where: {
                clientId_lineNumber_date: {
                    clientId,
                    lineNumber,
                    date: parsedDate
                }
            }
        });

        if (existing) {
            return this.prisma.cashInHand.update({
                where: { id: existing.id },
                data: {
                    ...countsAndTotal,
                    updatedBy: superAdminId ?? null
                }
            });
        } else {
            return this.prisma.cashInHand.create({
                data: {
                    clientId,
                    lineNumber,
                    date: parsedDate,
                    ...countsAndTotal,
                    createdBy: superAdminId ?? null,
                    updatedBy: superAdminId ?? null
                }
            });
        }
    }
}
