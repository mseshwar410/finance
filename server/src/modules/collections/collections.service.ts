import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { SaveCollectionDto } from './dto/collections.dto';

@Injectable()
export class CollectionsService {
    constructor(private readonly prisma: PrismaService) {}

    async getClientIdBySuperAdmin(superAdminId: number): Promise<number | null> {
        const client = await this.prisma.client.findFirst({
            where: { superAdminId }
        });
        return client ? client.id : null;
    }

    private normalizeDate(dateStr: string): Date {
        // Trim and clean input
        const clean = dateStr.trim();
        const parts = clean.split('-');
        let parsedDate: Date;

        if (parts.length === 3) {
            const part1 = parseInt(parts[0], 10);
            const part2 = parseInt(parts[1], 10);
            const part3 = parseInt(parts[2], 10);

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
                throw new BadRequestException('Invalid collection date format');
            }
            parsedDate = new Date(Date.UTC(temp.getFullYear(), temp.getMonth(), temp.getDate()));
        }

        if (isNaN(parsedDate.getTime())) {
            throw new BadRequestException('Invalid collection date format');
        }

        return parsedDate;
    }

    async upsertCollection(clientId: number, data: SaveCollectionDto) {
        const parsedDate = this.normalizeDate(data.collectionDate);

        // Verify loan account exists and belongs to client
        const loanAccount = await this.prisma.loanAccount.findFirst({
            where: {
                id: data.loanAccountId,
                clientId
            }
        });

        if (!loanAccount) {
            throw new BadRequestException('Loan account not found');
        }

        // Check if there is already an entry for this date
        const existing = await this.prisma.collection.findUnique({
            where: {
                clientId_loanAccountId_collectionDate: {
                    clientId,
                    loanAccountId: data.loanAccountId,
                    collectionDate: parsedDate
                }
            }
        });

        let collection;
        if (existing) {
            collection = await this.prisma.collection.update({
                where: { id: existing.id },
                data: {
                    collectionAmount: data.collectionAmount,
                    collectedAmount: data.collectedAmount
                }
            });
        } else {
            collection = await this.prisma.collection.create({
                data: {
                    clientId,
                    loanAccountId: data.loanAccountId,
                    collectionDate: parsedDate,
                    collectionAmount: data.collectionAmount,
                    collectedAmount: data.collectedAmount
                }
            });
        }

        // Fetch all collections to return updated summary
        const allCollections = await this.prisma.collection.findMany({
            where: { loanAccountId: data.loanAccountId }
        });

        const paidAmount = allCollections.reduce((sum, col) => sum + col.collectedAmount, 0);
        const paidDues = allCollections.filter(col => col.collectedAmount > 0).length;

        return {
            collection,
            paidAmount,
            paidDues
        };
    }

    async getHistoryForAccount(clientId: number, loanAccountId: number) {
        const account = await this.prisma.loanAccount.findFirst({
            where: {
                id: loanAccountId,
                clientId
            }
        });

        if (!account) {
            throw new BadRequestException('Loan account not found');
        }

        return this.prisma.collection.findMany({
            where: {
                loanAccountId,
                clientId
            },
            orderBy: {
                collectionDate: 'asc'
            }
        });
    }

    async getCollectionsByDate(clientId: number, dateStr: string) {
        const parsedDate = this.normalizeDate(dateStr);

        const collections = await this.prisma.collection.findMany({
            where: {
                clientId,
                collectionDate: parsedDate
            },
            include: {
                loanAccount: {
                    include: {
                        customer: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        return collections.map(col => ({
            id: col.id,
            collectionDate: col.collectionDate,
            collectionAmount: col.collectionAmount,
            collectedAmount: col.collectedAmount,
            accountNo: col.loanAccount.accountNo,
            customerName: col.loanAccount.customer.name,
            lineNumber: col.loanAccount.lineNumber
        }));
    }
}
