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
        // Trim, clean input and normalize separators
        const clean = dateStr.trim().replace(/\//g, '-');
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

    private resolveSplitAmounts(data: SaveCollectionDto): {
        cashAmount: number;
        upiAmount: number;
        collectedAmount: number;
        paymentMode: 'CASH' | 'UPI' | 'SPLIT';
    } {
        const hasExplicitSplit = data.cashAmount !== undefined || data.upiAmount !== undefined;
        const cashAmount = hasExplicitSplit
            ? Number(data.cashAmount || 0)
            : (data.paymentMode === 'UPI' ? 0 : Number(data.collectedAmount || 0));
        const upiAmount = hasExplicitSplit
            ? Number(data.upiAmount || 0)
            : (data.paymentMode === 'UPI' ? Number(data.collectedAmount || 0) : 0);
        const collectedAmount = hasExplicitSplit
            ? cashAmount + upiAmount
            : Number(data.collectedAmount ?? cashAmount + upiAmount);
        const paymentMode: 'CASH' | 'UPI' | 'SPLIT' =
            cashAmount > 0 && upiAmount > 0
                ? 'SPLIT'
                : upiAmount > 0
                    ? 'UPI'
                    : (data.paymentMode === 'UPI' ? 'UPI' : 'CASH');
        return { cashAmount, upiAmount, collectedAmount, paymentMode };
    }

    async upsertCollection(clientId: number, data: SaveCollectionDto, superAdminId?: number) {
        const parsedDate = this.normalizeDate(data.collectionDate);
        const resolved = this.resolveSplitAmounts(data);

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

        if (loanAccount.status === 'CLOSED') {
            throw new BadRequestException('Cannot record or edit payments for a closed account');
        }

        const collection = await this.prisma.executeTransaction(
            async tx => {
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
                            collectedAmount: resolved.collectedAmount,
                            cashAmount: resolved.cashAmount,
                            upiAmount: resolved.upiAmount,
                            paymentMode: resolved.paymentMode,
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
                            collectedAmount: resolved.collectedAmount,
                            cashAmount: resolved.cashAmount,
                            upiAmount: resolved.upiAmount,
                            paymentMode: resolved.paymentMode,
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
                let updatedCol = col;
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
                    if (c.id === col.id) {
                        updatedCol = { ...col, balanceAmount };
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

                return updatedCol;
            },
            {
                maxWait: 5000,
                timeout: 10000
            }
        );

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
            collectionDate: parsedDate,
            deletedAt: null
        };

        if (lineNumber !== undefined && lineNumber !== null && !Number.isNaN(lineNumber)) {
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
            loanAccountId: col.loanAccountId,
            collectionDate: col.collectionDate,
            createdAt: col.createdAt,
            collectionAmount: col.collectionAmount,
            collectedAmount: col.collectedAmount,
            cashAmount: col.cashAmount ?? (col.paymentMode === 'CASH' ? col.collectedAmount : 0),
            upiAmount: col.upiAmount ?? (col.paymentMode === 'UPI' ? col.collectedAmount : 0),
            amount: col.collectedAmount,
            balanceAmount: col.balanceAmount,
            paymentMode: col.paymentMode,
            accountNo: col.loanAccount?.accountNo,
            customerName: col.loanAccount?.customer?.name || '',
            lineNumber: col.loanAccount?.lineNumber,
            status: col.loanAccount?.status,
            closedDate: col.loanAccount?.closedDate || null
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

    async updateCollectionOrder(clientId: number, accounts: string[], lineNumber?: number) {
        const operations = accounts.map((accountNoStr, i) => {
            const accountNo = Number.parseInt(accountNoStr, 10);
            const whereClause: any = {
                clientId,
                accountNo: !isNaN(accountNo) ? accountNo : 0,
                status: 'ACTIVE'
            };
            if (lineNumber !== undefined && !isNaN(lineNumber)) {
                whereClause.lineNumber = lineNumber;
            }
            return this.prisma.loanAccount.updateMany({
                where: whereClause,
                data: {
                    collectionOrder: i + 1
                }
            });
        });
        return this.prisma.$transaction(operations);
    }

    async upsertBulkCollections(clientId: number, collections: SaveCollectionDto[], superAdminId?: number) {
        if (collections.length === 0) {
            return { success: true, count: 0, collections: [] };
        }

        const accountIds = Array.from(new Set(collections.map(c => c.loanAccountId)));

        // 1. Fetch all relevant loan accounts
        const loanAccounts = await this.prisma.loanAccount.findMany({
            where: { id: { in: accountIds }, clientId }
        });
        const loanAccountMap = new Map(loanAccounts.map(a => [a.id, a]));

        // Check if all requested accounts exist
        for (const id of accountIds) {
            const acc = loanAccountMap.get(id);
            if (!acc) {
                throw new BadRequestException(`Loan account ID ${id} not found`);
            }
            if (acc.status === 'CLOSED') {
                throw new BadRequestException(`Cannot record or edit payments for closed account #${acc.accountNo}`);
            }
        }

        // 2. Fetch all existing collections for these accounts
        const allCollections = await this.prisma.collection.findMany({
            where: { loanAccountId: { in: accountIds }, clientId },
            orderBy: [{ collectionDate: 'asc' }, { id: 'asc' }]
        });

        // Group existing collections by loanAccountId
        const collectionsByAccount = new Map<number, any[]>();
        for (const id of accountIds) {
            collectionsByAccount.set(id, []);
        }
        for (const c of allCollections) {
            collectionsByAccount.get(c.loanAccountId)?.push(c);
        }

        const operations: any[] = [];
        let tempIdCounter = -1;

        // 3. Process each input collection in-memory
        for (const input of collections) {
            const parsedDate = this.normalizeDate(input.collectionDate);
            const resolved = this.resolveSplitAmounts(input);
            const accountCols = collectionsByAccount.get(input.loanAccountId) || [];

            // Find if there's an existing collection for this date
            const existingIndex = accountCols.findIndex(
                c => new Date(c.collectionDate).getTime() === parsedDate.getTime()
            );

            if (existingIndex !== -1) {
                // Update in-memory
                const existing = accountCols[existingIndex];
                existing.collectionAmount = input.collectionAmount;
                existing.collectedAmount = resolved.collectedAmount;
                existing.cashAmount = resolved.cashAmount;
                existing.upiAmount = resolved.upiAmount;
                existing.paymentMode = resolved.paymentMode;
                existing.updatedBy = superAdminId ?? null;
            } else {
                // Create a temporary object in-memory
                const newCol = {
                    id: tempIdCounter--,
                    loanAccountId: input.loanAccountId,
                    collectionDate: parsedDate,
                    collectionAmount: input.collectionAmount,
                    collectedAmount: resolved.collectedAmount,
                    cashAmount: resolved.cashAmount,
                    upiAmount: resolved.upiAmount,
                    paymentMode: resolved.paymentMode,
                    createdBy: superAdminId ?? null,
                    updatedBy: superAdminId ?? null,
                    balanceAmount: 0 // Will be calculated below
                };
                accountCols.push(newCol);
            }
        }

        // 4. Sort and Recalculate running balance for each affected loanAccountId
        for (const loanAccountId of accountIds) {
            const loanAccount = loanAccountMap.get(loanAccountId)!;
            const accountCols = collectionsByAccount.get(loanAccountId) || [];

            // Sort collections: by date asc, then by id asc (new items with negative temp IDs will be placed in their order of insertion at the end of the same day)
            accountCols.sort((a, b) => {
                const diff = new Date(a.collectionDate).getTime() - new Date(b.collectionDate).getTime();
                if (diff !== 0) return diff;
                return a.id - b.id;
            });

            let runningTotalPaid = 0;
            const totalLoan = loanAccount.loanAmount + loanAccount.interestAmount;

            for (const c of accountCols) {
                runningTotalPaid += c.collectedAmount;
                const balanceAmount = totalLoan - runningTotalPaid;

                if (c.id > 0) {
                    // Existing collection: check if balanceAmount changed
                    if (c.balanceAmount !== balanceAmount) {
                        operations.push(
                            this.prisma.collection.update({
                                where: { id: c.id },
                                data: {
                                    collectionAmount: c.collectionAmount,
                                    collectedAmount: c.collectedAmount,
                                    cashAmount: c.cashAmount ?? 0,
                                    upiAmount: c.upiAmount ?? 0,
                                    paymentMode: c.paymentMode,
                                    balanceAmount,
                                    updatedBy: superAdminId ?? null
                                }
                            })
                        );
                    } else {
                        // If collection was modified but running balance didn't change (e.g. only paymentMode changed)
                        const matchingInput = collections.find(
                            inp =>
                                inp.loanAccountId === loanAccountId &&
                                this.normalizeDate(inp.collectionDate).getTime() ===
                                    new Date(c.collectionDate).getTime()
                        );
                        if (matchingInput) {
                            operations.push(
                                this.prisma.collection.update({
                                    where: { id: c.id },
                                    data: {
                                        collectionAmount: c.collectionAmount,
                                        collectedAmount: c.collectedAmount,
                                        cashAmount: c.cashAmount ?? 0,
                                        upiAmount: c.upiAmount ?? 0,
                                        paymentMode: c.paymentMode,
                                        updatedBy: superAdminId ?? null
                                    }
                                })
                            );
                        }
                    }
                } else {
                    // New collection: queue it for creation with computed balanceAmount
                    c.balanceAmount = balanceAmount;
                    operations.push(
                        this.prisma.collection.create({
                            data: {
                                clientId,
                                loanAccountId: c.loanAccountId,
                                collectionDate: c.collectionDate,
                                collectionAmount: c.collectionAmount,
                                collectedAmount: c.collectedAmount,
                                cashAmount: c.cashAmount ?? 0,
                                upiAmount: c.upiAmount ?? 0,
                                paymentMode: c.paymentMode,
                                balanceAmount: c.balanceAmount,
                                createdBy: c.createdBy,
                                updatedBy: c.updatedBy
                            }
                        })
                    );
                }
            }

            // Queue parent LoanAccount update
            operations.push(
                this.prisma.loanAccount.update({
                    where: { id: loanAccountId },
                    data: {
                        paidAmount: runningTotalPaid,
                        balanceAmount: totalLoan - runningTotalPaid
                    }
                })
            );
        }

        // 5. Execute all operations in a single database transaction batch
        const transactionResults = await this.prisma.$transaction(operations);

        // Extract and filter the returned collection records
        const upsertedCollections = transactionResults.filter(
            res => res && typeof res === 'object' && 'collectionDate' in res
        );

        return {
            success: true,
            count: upsertedCollections.length,
            collections: upsertedCollections
        };
    }
}
