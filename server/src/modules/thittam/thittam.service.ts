import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ThittamService {
    constructor(private readonly prisma: PrismaService) { }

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
                throw new Error('Invalid date format');
            }
            parsedDate = new Date(Date.UTC(temp.getFullYear(), temp.getMonth(), temp.getDate()));
        }

        if (isNaN(parsedDate.getTime())) {
            throw new Error('Invalid date format');
        }

        return parsedDate;
    }

    async getThittamReport(clientId: number, lineNumber: number, dateStr: string) {
        let parsedDate: Date;
        try {
            parsedDate = this.normalizeDate(dateStr);
        } catch (err) {
            throw new Error('Invalid date format');
        }

        const nextDayDate = new Date(parsedDate.getTime() + 24 * 60 * 60 * 1000);

        const accounts = await this.prisma.loanAccount.findMany({
            where: { clientId, lineNumber, deletedAt: null },
            include: {
                customer: true,
                collections: {
                    where: {
                        deletedAt: null,
                        collectionDate: { lt: nextDayDate }
                    }
                }
            },
            orderBy: [{ collectionOrder: 'asc' }, { accountNo: 'asc' }]
        });

        const collections = await this.prisma.collection.findMany({
            where: {
                clientId,
                deletedAt: null,
                collectionDate: {
                    gte: parsedDate,
                    lt: nextDayDate
                },
                loanAccount: {
                    lineNumber: lineNumber,
                    deletedAt: null
                }
            },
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

        const mappedCollections = collections.map(col => ({
            id: col.id,
            collectionDate: col.collectionDate,
            createdAt: col.createdAt,
            collectionAmount: col.collectionAmount,
            collectedAmount: col.collectedAmount,
            cashAmount: col.cashAmount ?? (col.paymentMode === 'CASH' ? col.collectedAmount : 0),
            upiAmount: col.upiAmount ?? (col.paymentMode === 'UPI' ? col.collectedAmount : 0),
            balanceAmount: col.balanceAmount,
            paymentMode: col.paymentMode,
            accountNo: col.loanAccount.accountNo,
            customerName: col.loanAccount.customer?.name || '',
            lineNumber: col.loanAccount.lineNumber,
            status: col.loanAccount.status
        }));

        const cashInHand = await this.prisma.cashInHand.findUnique({
            where: {
                clientId_lineNumber_date: {
                    clientId,
                    lineNumber,
                    date: parsedDate
                }
            }
        });

        const vouchers = await this.prisma.voucher.findMany({
            where: {
                clientId,
                voucherDate: parsedDate,
                OR: [
                    { lineNumber: lineNumber },
                    { category: 'EMPLOYEE_VOUCHER' }
                ]
            },
            include: {
                expense: true,
                employee: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                customer: {
                    select: {
                        id: true,
                        customerCode: true,
                        name: true
                    }
                }
            },
            orderBy: {
                voucherDate: 'desc'
            }
        });

        const chitEntries = await this.prisma.chitEntry.findMany({
            where: {
                paidDate: parsedDate,
                chit: {
                    orgId: clientId,
                    lineNo: lineNumber.toString()
                }
            },
            include: {
                chit: true
            }
        });

        const customerCodes = Array.from(new Set(chitEntries.map(e => e.chit?.chitNameCustId).filter(Boolean)));
        const customers = await this.prisma.customer.findMany({
            where: {
                clientId,
                customerCode: { in: customerCodes }
            },
            select: {
                customerCode: true,
                name: true
            }
        });
        const customerMap = new Map(customers.map(c => [c.customerCode, c.name]));

        const formatChitAmount = (amount: number) => {
            const lakhs = amount / 100000;
            return `${lakhs}L`;
        };

        const chitFundDetails = chitEntries.map(entry => {
            const customerName = customerMap.get(entry.chit?.chitNameCustId) || '';
            const chitAmtStr = entry.chit ? formatChitAmount(entry.chit.chitAmount) : '';
            const name = customerName ? `${customerName} (${chitAmtStr})` : chitAmtStr;
            return {
                name,
                dueNo: entry.dueNo,
                dueAmount: entry.dueAmount,
                picked: entry.picked
            };
        });

        const chitFundSum = chitEntries.reduce((sum, entry) => sum + (entry.dueAmount || 0), 0);

        // --- Optimized Aggregations for dbComputedValues ---
        const toYYYYMMDD = (d: Date | null | undefined) => {
            if (!d) return '';
            try {
                return new Date(d).toISOString().split('T')[0];
            } catch {
                return '';
            }
        };

        const selectedDateStr = toYYYYMMDD(parsedDate); // Normalized YYYY-MM-DD

        // Opening Balance = exact CashInHand of the previous day (most recent CashInHand prior to parsedDate)
        const prevCashInHand = await this.prisma.cashInHand.findFirst({
            where: {
                clientId,
                lineNumber,
                date: { lt: parsedDate }
            },
            orderBy: { date: 'desc' }
        });
        const openingBalance = prevCashInHand ? Number(prevCashInHand.totalAmount || 0) : 0;

        // 1. Accounts opened today
        const accountsOpenedToday = accounts.filter(acc => {
            const openDateStr = toYYYYMMDD(acc.openDate);
            return openDateStr === selectedDateStr;
        });

        // 2. Accounts closed today
        const accountsClosedToday = accounts.filter(acc => {
            if (acc.status !== 'CLOSED') return false;
            const closedDateStr = toYYYYMMDD(acc.closedDate);
            return closedDateStr === selectedDateStr;
        });

        // 3. Financial aggregates from today's opened accounts
        const dbTotalLoanAmount = accountsOpenedToday.reduce((sum, acc) => sum + (acc.loanAmount || 0), 0);
        const dbInterestAmount = accountsOpenedToday.reduce((sum, acc) => sum + (acc.interestAmount || 0), 0);
        const dbProcessingFee = accountsOpenedToday.reduce((sum, acc) => sum + (acc.processingAmount || 0), 0);

        // 4. Compute Collection Categories (Current vs Overdue Collection) - dateStr based!
        let dbCurrentCollection = 0;
        let dbOverdueCollection = 0;
        let dbCurrentCollectionUPI = 0;
        let dbOverdueCollectionUPI = 0;
        let dbPaidAccounts = 0;

        const isMaturityPassedAsOf = (openDate: Date, overDueDays: number | null | undefined): boolean => {
            const openDateStr = toYYYYMMDD(openDate);
            if (!openDateStr) return false;
            const openMidnight = new Date(`${openDateStr}T00:00:00.000Z`).getTime();
            const days = overDueDays ?? 100;
            const maturityDate = new Date(openMidnight + days * 24 * 60 * 60 * 1000);
            return selectedDateStr > toYYYYMMDD(maturityDate);
        };

        const collectionAccountMap = new Map(collections.map(c => [c.id, c.loanAccount]));
        const isCollectionOverdue = (colId: number): boolean => {
            const acc = collectionAccountMap.get(colId);
            if (!acc) return false;
            return isMaturityPassedAsOf(acc.openDate, acc.overDueDays);
        };

        mappedCollections.forEach(col => {
            if (col.collectedAmount > 0) {
                dbPaidAccounts++;
                const hasSplitFields = (col.cashAmount || 0) > 0 || (col.upiAmount || 0) > 0;
                const upiAmt = hasSplitFields
                    ? Number(col.upiAmount || 0)
                    : (col.paymentMode === 'UPI' ? col.collectedAmount : 0);

                if (isCollectionOverdue(col.id)) {
                    dbOverdueCollection += col.collectedAmount;
                    dbOverdueCollectionUPI += upiAmt;
                } else {
                    dbCurrentCollection += col.collectedAmount;
                    dbCurrentCollectionUPI += upiAmt;
                }
            }
        });

        // 5. Reconstruct historical active accounts and balances strictly up to selectedDateStr
        let dbCurrentAccounts = 0;
        let dbOverdueAccounts = 0;
        let dbUnpaidAccounts = 0;
        let dbCurrentBalance = 0;
        let dbOverdueBalance = 0;

        const activeAccountsAsOfDate = accounts.filter(acc => {
            const openDateStr = toYYYYMMDD(acc.openDate);
            if (!openDateStr || openDateStr > selectedDateStr) return false;

            if (acc.closedDate) {
                const closedDateStr = toYYYYMMDD(acc.closedDate);
                return closedDateStr > selectedDateStr;
            }
            return acc.status === 'ACTIVE';
        });

        const paidAccountIdsToday = new Set(
            collections.filter(col => col.collectedAmount > 0).map(col => col.loanAccountId)
        );

        activeAccountsAsOfDate.forEach(acc => {
            const isOverdue = isMaturityPassedAsOf(acc.openDate, acc.overDueDays);
            const totalLoan = (acc.loanAmount || 0) + (acc.interestAmount || 0);
            const paidUpToDate = acc.collections.reduce((sum, col) => sum + (col.collectedAmount || 0), 0);
            const balanceAsOfDate = totalLoan - paidUpToDate;

            if (isOverdue) {
                dbOverdueAccounts++;
                dbOverdueBalance += balanceAsOfDate;
            } else {
                dbCurrentAccounts++;
                dbCurrentBalance += balanceAsOfDate;
            }

            if (!paidAccountIdsToday.has(acc.id)) {
                dbUnpaidAccounts++;
            }
        });

        // Compute Today's Closed Account Plus/Minus difference values
        let dbCurrentAccountPlus = 0;
        let dbOverdueAccountPlus = 0;
        let dbCurrentAccountMinus = 0;
        let dbOverdueAccountMinus = 0;

        accountsClosedToday.forEach(acc => {
            const totalloan = (acc.loanAmount || 0) + (acc.interestAmount || 0);
            const paidAmount = acc.collections.reduce((sum, col) => sum + (col.collectedAmount || 0), 0);
            const isOverdue = isMaturityPassedAsOf(acc.openDate, acc.overDueDays);

            if (paidAmount > totalloan) {
                const diff = paidAmount - totalloan;
                if (isOverdue) {
                    dbOverdueAccountPlus += diff;
                } else {
                    dbCurrentAccountPlus += diff;
                }
            } else if (paidAmount < totalloan) {
                const diff = totalloan - paidAmount;
                if (isOverdue) {
                    dbOverdueAccountMinus += diff;
                } else {
                    dbCurrentAccountMinus += diff;
                }
            }
        });

        // 6. Today's Cash In Hand total
        const dbCashInHand = cashInHand?.totalAmount || 0;

        // 7. Voucher Aggregates
        const lvCreditAmt = vouchers
            .filter(v => v.voucherType === 'RECEIPT' && v.category === 'LINE_VOUCHER')
            .reduce((sum, v) => sum + Number(v.amount), 0);

        const lineInvestment = vouchers
            .filter(v => v.voucherType === 'RECEIPT' && v.category === 'LINE_INVESTMENT_VOUCHER')
            .reduce((sum, v) => sum + Number(v.amount), 0);

        const linePlus = vouchers
            .filter(v => v.voucherType === 'RECEIPT' && v.category === 'LINE_PLUS_VOUCHER')
            .reduce((sum, v) => sum + Number(v.amount), 0);

        const expenses = vouchers
            .filter(v => v.voucherType === 'PAYMENT' && v.category === 'EXPENSE_VOUCHER')
            .reduce((sum, v) => sum + Number(v.amount), 0);

        const employeePayment = vouchers
            .filter(v => v.voucherType === 'PAYMENT' && v.category === 'EMPLOYEE_VOUCHER')
            .reduce((sum, v) => sum + Number(v.amount), 0);
        const employeeReceipt = vouchers
            .filter(v => v.voucherType === 'RECEIPT' && v.category === 'EMPLOYEE_VOUCHER')
            .reduce((sum, v) => sum + Number(v.amount), 0);

        const employeeCreditAmt = employeeReceipt;
        const employeeDebitAmt = employeePayment;

        const lineReturn = vouchers
            .filter(v => v.voucherType === 'PAYMENT' && v.category === 'LINE_RETURN_VOUCHER')
            .reduce((sum, v) => sum + Number(v.amount), 0);

        const lineMinus = vouchers
            .filter(v => v.voucherType === 'PAYMENT' && v.category === 'LINE_MINUS_VOUCHER')
            .reduce((sum, v) => sum + Number(v.amount), 0);

        const lvDebitAmount = vouchers
            .filter(v => v.voucherType === 'PAYMENT' && v.category === 'LINE_VOUCHER')
            .reduce((sum, v) => sum + Number(v.amount), 0);

        const dbComputedValues = {
            openingBalance,
            currentCollection: dbCurrentCollection,
            overdueCollection: dbOverdueCollection,
            currentCollectionUPI: dbCurrentCollectionUPI,
            overdueCollectionUPI: dbOverdueCollectionUPI,
            currentAccountPlus: dbCurrentAccountPlus,
            overdueAccountPlus: dbOverdueAccountPlus,
            currentAccountMinus: dbCurrentAccountMinus,
            overdueAccountMinus: dbOverdueAccountMinus,
            interestAmount: dbInterestAmount,
            processingFee: dbProcessingFee,
            totalLoanAmount: dbTotalLoanAmount + dbInterestAmount,
            totalCollection: dbCurrentCollection + dbOverdueCollection,
            paidAccounts: dbPaidAccounts,
            openAccounts: accountsOpenedToday.length,
            closeAccounts: accountsClosedToday.length,
            currentAccounts: dbCurrentAccounts,
            overdueAccounts: dbOverdueAccounts,
            unpaidAccounts: dbUnpaidAccounts,
            currentBalance: dbCurrentBalance,
            overdueBalance: dbOverdueBalance,
            cashInHand: dbCashInHand,
            lvCreditAmt,
            lineInvestment,
            linePlus,
            expenses,
            employeeCreditAmt,
            employeeDebitAmt,
            chitFund: chitFundSum,
            lineReturn,
            lineMinus,
            lvDebitAmount,
            groupNumber: 1
        };

        const currentCollectionList = mappedCollections.filter(
            col => col.collectedAmount > 0 && !isCollectionOverdue(col.id)
        );

        const overdueCollectionList = mappedCollections.filter(
            col => col.collectedAmount > 0 && isCollectionOverdue(col.id)
        );

        return {
            cashInHand,
            vouchers,
            chitFund: chitFundDetails,
            dbComputedValues,
            currentCollectionList,
            overdueCollectionList
        };
    }

    async getDailyThittamMonthWise(
        clientId: number,
        monthStr?: string,
        lineNumber?: number,
        fromDateStr?: string,
        toDateStr?: string
    ) {
        let rangeStart: Date;
        let rangeEndExclusive: Date;

        if (fromDateStr && toDateStr) {
            const parsedFrom = this.normalizeDate(fromDateStr);
            const parsedTo = this.normalizeDate(toDateStr);
            if (parsedFrom > parsedTo) {
                throw new Error('fromDate must be less than or equal to toDate');
            }
            rangeStart = parsedFrom;
            rangeEndExclusive = new Date(parsedTo.getTime() + 24 * 60 * 60 * 1000);
        } else if (monthStr) {
            const [yearStr, mStr] = monthStr.split('-');
            const year = Number.parseInt(yearStr, 10);
            const month = Number.parseInt(mStr, 10);
            if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
                throw new Error('Invalid month format (expected YYYY-MM)');
            }
            rangeStart = new Date(Date.UTC(year, month - 1, 1));
            rangeEndExclusive = new Date(Date.UTC(year, month, 1));
        } else {
            throw new Error('fromDate & toDate or month is required');
        }

        const toYYYYMMDD = (d: Date | null | undefined) => {
            if (!d) return '';
            try {
                return new Date(d).toISOString().split('T')[0];
            } catch {
                return '';
            }
        };

        const accountWhere: any = {
            clientId,
            deletedAt: null,
            openDate: { gte: rangeStart, lt: rangeEndExclusive }
        };
        if (lineNumber !== undefined) {
            accountWhere.lineNumber = lineNumber;
        }

        const collectionWhere: any = {
            clientId,
            deletedAt: null,
            collectedAmount: { gt: 0 },
            collectionDate: { gte: rangeStart, lt: rangeEndExclusive },
            loanAccount: {
                deletedAt: null,
                ...(lineNumber !== undefined ? { lineNumber } : {})
            }
        };

        const voucherWhere: any = {
            clientId,
            voucherDate: { gte: rangeStart, lt: rangeEndExclusive }
        };
        if (lineNumber !== undefined) {
            voucherWhere.OR = [
                { lineNumber },
                { category: 'EMPLOYEE_VOUCHER' }
            ];
        }

        const chitWhere: any = {
            paidDate: { gte: rangeStart, lt: rangeEndExclusive },
            chit: {
                orgId: clientId,
                ...(lineNumber !== undefined ? { lineNo: lineNumber.toString() } : {})
            }
        };

        const [openedAccounts, collections, vouchers, chitEntries] = await Promise.all([
            this.prisma.loanAccount.findMany({
                where: accountWhere,
                select: {
                    openDate: true,
                    loanAmount: true,
                    interestAmount: true,
                    processingAmount: true
                }
            }),
            this.prisma.collection.findMany({
                where: collectionWhere,
                select: {
                    collectionDate: true,
                    collectedAmount: true,
                    loanAccount: {
                        select: {
                            openDate: true,
                            overDueDays: true
                        }
                    }
                }
            }),
            this.prisma.voucher.findMany({
                where: voucherWhere,
                select: {
                    voucherDate: true,
                    voucherType: true,
                    category: true,
                    amount: true
                }
            }),
            this.prisma.chitEntry.findMany({
                where: chitWhere,
                select: {
                    paidDate: true,
                    dueAmount: true
                }
            })
        ]);

        const dayMap = new Map<string, {
            date: string;
            totalCollection: number;
            currentCollection: number;
            overdueCollection: number;
            interestAmount: number;
            loanAmount: number;
            expenseAmount: number;
            processingFees: number;
            linePlus: number;
            lineMinus: number;
            chitFund: number;
            restAmt: number;
            _extraCredits: number;
            _extraDebits: number;
        }>();

        for (let t = rangeStart.getTime(); t < rangeEndExclusive.getTime(); t += 24 * 60 * 60 * 1000) {
            const dStr = toYYYYMMDD(new Date(t));
            dayMap.set(dStr, {
                date: dStr,
                totalCollection: 0,
                currentCollection: 0,
                overdueCollection: 0,
                interestAmount: 0,
                loanAmount: 0,
                expenseAmount: 0,
                processingFees: 0,
                linePlus: 0,
                lineMinus: 0,
                chitFund: 0,
                restAmt: 0,
                _extraCredits: 0,
                _extraDebits: 0
            });
        }

        for (const acc of openedAccounts) {
            const dStr = toYYYYMMDD(acc.openDate);
            const row = dayMap.get(dStr);
            if (!row) continue;
            row.loanAmount += Number(acc.loanAmount || 0);
            row.interestAmount += Number(acc.interestAmount || 0);
            row.processingFees += Number(acc.processingAmount || 0);
        }

        for (const col of collections) {
            const dStr = toYYYYMMDD(col.collectionDate);
            const row = dayMap.get(dStr);
            if (!row) continue;
            const amt = Number(col.collectedAmount || 0);
            if (amt <= 0) continue;

            const openDateStr = toYYYYMMDD(col.loanAccount?.openDate);
            let isOverdue = false;
            if (openDateStr) {
                const openMidnight = new Date(`${openDateStr}T00:00:00.000Z`).getTime();
                const days = col.loanAccount?.overDueDays ?? 100;
                const maturityDateStr = toYYYYMMDD(new Date(openMidnight + days * 24 * 60 * 60 * 1000));
                isOverdue = dStr > maturityDateStr;
            }

            if (isOverdue) {
                row.overdueCollection += amt;
            } else {
                row.currentCollection += amt;
            }
            row.totalCollection += amt;
        }

        for (const v of vouchers) {
            const dStr = toYYYYMMDD(v.voucherDate);
            const row = dayMap.get(dStr);
            if (!row) continue;
            const amt = Number(v.amount || 0);
            if (v.voucherType === 'PAYMENT' && v.category === 'EXPENSE_VOUCHER') {
                row.expenseAmount += amt;
            } else if (v.voucherType === 'RECEIPT' && v.category === 'LINE_PLUS_VOUCHER') {
                row.linePlus += amt;
            } else if (v.voucherType === 'PAYMENT' && v.category === 'LINE_MINUS_VOUCHER') {
                row.lineMinus += amt;
            } else if (v.voucherType === 'RECEIPT') {
                row._extraCredits += amt;
            } else if (v.voucherType === 'PAYMENT') {
                row._extraDebits += amt;
            }
        }

        for (const ce of chitEntries) {
            const dStr = toYYYYMMDD(ce.paidDate);
            const row = dayMap.get(dStr);
            if (!row) continue;
            row.chitFund += Number(ce.dueAmount || 0);
        }

        const days = Array.from(dayMap.values()).map((r) => {
            const credits = r.totalCollection + r.processingFees + r.linePlus + r._extraCredits;
            const debits = r.loanAmount + r.expenseAmount + r.lineMinus + r.chitFund + r._extraDebits;
            return {
                date: r.date,
                totalCollection: r.totalCollection,
                currentCollection: r.currentCollection,
                overdueCollection: r.overdueCollection,
                interestAmount: r.interestAmount,
                loanAmount: r.loanAmount,
                expenseAmount: r.expenseAmount,
                processingFees: r.processingFees,
                linePlus: r.linePlus,
                lineMinus: r.lineMinus,
                chitFund: r.chitFund,
                restAmt: credits - debits
            };
        });

        const totals = days.reduce(
            (acc, r) => {
                acc.totalCollection += r.totalCollection;
                acc.currentCollection += r.currentCollection;
                acc.overdueCollection += r.overdueCollection;
                acc.interestAmount += r.interestAmount;
                acc.loanAmount += r.loanAmount;
                acc.expenseAmount += r.expenseAmount;
                acc.processingFees += r.processingFees;
                acc.linePlus += r.linePlus;
                acc.lineMinus += r.lineMinus;
                acc.chitFund += r.chitFund;
                acc.restAmt += r.restAmt;
                return acc;
            },
            {
                totalCollection: 0,
                currentCollection: 0,
                overdueCollection: 0,
                interestAmount: 0,
                loanAmount: 0,
                expenseAmount: 0,
                processingFees: 0,
                linePlus: 0,
                lineMinus: 0,
                chitFund: 0,
                restAmt: 0
            }
        );

        return {
            fromDate: toYYYYMMDD(rangeStart),
            toDate: toYYYYMMDD(new Date(rangeEndExclusive.getTime() - 24 * 60 * 60 * 1000)),
            lineNumber: lineNumber ?? 'all',
            days,
            totals
        };
    }
}
