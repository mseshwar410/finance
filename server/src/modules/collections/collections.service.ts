import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { SaveCollectionDto } from './dto/collections.dto';

@Injectable()
export class CollectionsService {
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
        // Trim and clean input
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
                throw new BadRequestException('Invalid collection date format');
            }
            parsedDate = new Date(Date.UTC(temp.getFullYear(), temp.getMonth(), temp.getDate()));
        }

        if (isNaN(parsedDate.getTime())) {
            throw new BadRequestException('Invalid collection date format');
        }

        return parsedDate;
    }

    async upsertCollection(clientId: number, data: SaveCollectionDto, superAdminId?: number) {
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

        const collection = await this.prisma.$transaction(async tx => {
            // Check if there is already an entry for this date
            const existing = await tx.collection.findUnique({
                where: {
                    clientId_loanAccountId_collectionDate: {
                        clientId,
                        loanAccountId: data.loanAccountId,
                        collectionDate: parsedDate
                    }
                }
            });

            let col;
            if (existing) {
                col = await tx.collection.update({
                    where: { id: existing.id },
                    data: {
                        collectionAmount: data.collectionAmount,
                        collectedAmount: data.collectedAmount,
                        paymentMode: data.paymentMode || 'CASH',
                        updatedBy: superAdminId ?? null
                    }
                });
            } else {
                col = await tx.collection.create({
                    data: {
                        clientId,
                        loanAccountId: data.loanAccountId,
                        collectionDate: parsedDate,
                        collectionAmount: data.collectionAmount,
                        collectedAmount: data.collectedAmount,
                        paymentMode: data.paymentMode || 'CASH',
                        createdBy: superAdminId ?? null,
                        updatedBy: superAdminId ?? null
                    }
                });
            }

            // Recalculate running balance Amount
            const collections = await tx.collection.findMany({
                where: { loanAccountId: data.loanAccountId },
                orderBy: [{ collectionDate: 'asc' }, { id: 'asc' }]
            });

            let runningTotalPaid = 0;
            const totalLoan = loanAccount.loanAmount + loanAccount.interestAmount;
            for (const c of collections) {
                runningTotalPaid += c.collectedAmount;
                const balanceAmount = totalLoan - runningTotalPaid;
                if (c.balanceAmount !== balanceAmount) {
                    await tx.collection.update({
                        where: { id: c.id },
                        data: { balanceAmount }
                    });
                }
            }

            // Update parent LoanAccount's cached paidAmount and balanceAmount
            await tx.loanAccount.update({
                where: { id: data.loanAccountId },
                data: {
                    paidAmount: runningTotalPaid,
                    balanceAmount: totalLoan - runningTotalPaid
                }
            });

            return col;
        }, {
            maxWait: 5000,
            timeout: 10000
        });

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

    async getCollectionsByDate(clientId: number, dateStr: string, lineNumber?: number) {
        const parsedDate = this.normalizeDate(dateStr);

        const whereClause: any = {
            clientId,
            collectionDate: parsedDate
        };

        if (lineNumber !== undefined && lineNumber !== null) {
            whereClause.loanAccount = {
                lineNumber: lineNumber
            };
        }

        const collections = await this.prisma.collection.findMany({
            where: whereClause,
            include: {
                loanAccount: {
                    include: {
                        customer: true
                    }
                }
            },
            orderBy: [
                {
                    loanAccount: {
                        collectionOrder: 'asc'
                    }
                },
                {
                    loanAccount: {
                        accountNo: 'asc'
                    }
                }
            ]
        });

        return collections.map(col => ({
            id: col.id,
            collectionDate: col.collectionDate,
            createdAt: col.createdAt,
            collectionAmount: col.collectionAmount,
            collectedAmount: col.collectedAmount,
            balanceAmount: col.balanceAmount,
            paymentMode: col.paymentMode,
            accountNo: col.loanAccount.accountNo,
            customerName: col.loanAccount.customer?.name || '',
            lineNumber: col.loanAccount.lineNumber,
            status: col.loanAccount.status
        }));
    }

    async getActiveAccountsForOrdering(clientId: number, lineNumber?: number) {
        const whereClause: any = {
            clientId,
            status: 'ACTIVE'
        };
        if (lineNumber !== undefined && lineNumber !== null) {
            whereClause.lineNumber = lineNumber;
        }

        return this.prisma.loanAccount.findMany({
            where: whereClause,
            include: {
                customer: true
            },
            orderBy: [{ collectionOrder: 'asc' }, { accountNo: 'asc' }]
        });
    }

    async updateCollectionOrder(clientId: number, accounts: string[]) {
        const operations = accounts.map((accountNoStr, i) => {
            const accountNo = Number.parseInt(accountNoStr, 10);
            return this.prisma.loanAccount.updateMany({
                where: {
                    clientId,
                    accountNo: !isNaN(accountNo) ? accountNo : 0,
                    status: 'ACTIVE'
                },
                data: {
                    collectionOrder: i + 1
                }
            });
        });
        return this.prisma.$transaction(operations);
    }

    async upsertBulkCollections(clientId: number, collections: SaveCollectionDto[], superAdminId?: number) {
        if (collections.length === 0) {
            return { success: true, count: 0 };
        }

        const results = await this.prisma.$transaction(async tx => {
            const affectedLoanAccountIds = new Set<number>();
            const upsertedCollections = [];

            for (const data of collections) {
                const parsedDate = this.normalizeDate(data.collectionDate);

                const loanAccount = await tx.loanAccount.findFirst({
                    where: {
                        id: data.loanAccountId,
                        clientId
                    }
                });

                if (!loanAccount) {
                    throw new BadRequestException(`Loan account ID ${data.loanAccountId} not found`);
                }

                affectedLoanAccountIds.add(data.loanAccountId);

                const existing = await tx.collection.findUnique({
                    where: {
                        clientId_loanAccountId_collectionDate: {
                            clientId,
                            loanAccountId: data.loanAccountId,
                            collectionDate: parsedDate
                        }
                    }
                });

                let col;
                if (existing) {
                    col = await tx.collection.update({
                        where: { id: existing.id },
                        data: {
                            collectionAmount: data.collectionAmount,
                            collectedAmount: data.collectedAmount,
                            paymentMode: data.paymentMode || 'CASH',
                            updatedBy: superAdminId ?? null
                        }
                    });
                } else {
                    col = await tx.collection.create({
                        data: {
                            clientId,
                            loanAccountId: data.loanAccountId,
                            collectionDate: parsedDate,
                            collectionAmount: data.collectionAmount,
                            collectedAmount: data.collectedAmount,
                            paymentMode: data.paymentMode || 'CASH',
                            createdBy: superAdminId ?? null,
                            updatedBy: superAdminId ?? null
                        }
                    });
                }
                upsertedCollections.push(col);
            }

            for (const loanAccountId of affectedLoanAccountIds) {
                const loanAccount = await tx.loanAccount.findUnique({
                    where: { id: loanAccountId }
                });

                if (!loanAccount) continue;

                const allCollections = await tx.collection.findMany({
                    where: { loanAccountId },
                    orderBy: [{ collectionDate: 'asc' }, { id: 'asc' }]
                });

                let runningTotalPaid = 0;
                const totalLoan = loanAccount.loanAmount + loanAccount.interestAmount;
                for (const c of allCollections) {
                    runningTotalPaid += c.collectedAmount;
                    const balanceAmount = totalLoan - runningTotalPaid;
                    if (c.balanceAmount !== balanceAmount) {
                        await tx.collection.update({
                            where: { id: c.id },
                            data: { balanceAmount }
                        });
                    }
                }

                await tx.loanAccount.update({
                    where: { id: loanAccountId },
                    data: {
                        paidAmount: runningTotalPaid,
                        balanceAmount: totalLoan - runningTotalPaid
                    }
                });
            }

            return upsertedCollections;
        }, {
            maxWait: 15000,
            timeout: 30000
        });

        return {
            success: true,
            count: results.length,
            collections: results
        };
    }
}
