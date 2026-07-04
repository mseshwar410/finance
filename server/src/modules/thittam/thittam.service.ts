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

        const accounts = await this.prisma.loanAccount.findMany({
            where: { clientId, lineNumber },
            include: {
                customer: true,
                collections: true
            },
            orderBy: [{ collectionOrder: 'asc' }, { accountNo: 'asc' }]
        });

        const collections = await this.prisma.collection.findMany({
            where: {
                clientId,
                collectionDate: parsedDate,
                loanAccount: {
                    lineNumber: lineNumber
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

        const selectedDateStr = dateStr; // Format: YYYY-MM-DD

        // --- Historical calculations for Opening Balance (pre-selectedDateStr) ---
        const histCollectionsSum = await this.prisma.collection.aggregate({
            where: {
                clientId,
                collectionDate: { lt: parsedDate },
                loanAccount: { lineNumber }
            },
            _sum: { collectedAmount: true }
        });
        const totalHistCollections = histCollectionsSum._sum.collectedAmount || 0;

        const histLoansOpened = await this.prisma.loanAccount.findMany({
            where: {
                clientId,
                lineNumber,
                openDate: { lt: parsedDate }
            },
            select: {
                loanAmount: true,
                interestAmount: true,
                processingAmount: true
            }
        });
        const totalHistLoanAmount = histLoansOpened.reduce((sum, l) => sum + (l.loanAmount || 0), 0);
        const totalHistInterestAmount = histLoansOpened.reduce((sum, l) => sum + (l.interestAmount || 0), 0);
        const totalHistProcessingFee = histLoansOpened.reduce((sum, l) => sum + (l.processingAmount || 0), 0);

        const histClosedAccounts = await this.prisma.loanAccount.findMany({
            where: {
                clientId,
                lineNumber,
                status: 'CLOSED',
                closedDate: { lt: parsedDate }
            },
            include: {
                collections: true
            }
        });
        let histAccountPlus = 0;
        let histAccountMinus = 0;
        histClosedAccounts.forEach(acc => {
            const totalloan = (acc.loanAmount || 0) + (acc.interestAmount || 0);
            const paidAmount = acc.collections.reduce((sum, col) => sum + (col.collectedAmount || 0), 0);
            if (paidAmount > totalloan) {
                histAccountPlus += (paidAmount - totalloan);
            } else if (paidAmount < totalloan) {
                histAccountMinus += (totalloan - paidAmount);
            }
        });

        const histVouchers = await this.prisma.voucher.findMany({
            where: {
                clientId,
                voucherDate: { lt: parsedDate },
                OR: [
                    { lineNumber: lineNumber },
                    { category: 'EMPLOYEE_VOUCHER' }
                ]
            },
            select: {
                voucherType: true,
                category: true,
                amount: true
            }
        });
        let histLvCredit = 0;
        let histInvestment = 0;
        let histLinePlus = 0;
        let histExpenses = 0;
        let histEmployeePayment = 0;
        let histEmployeeReceipt = 0;
        let histLineReturn = 0;
        let histLineMinus = 0;
        let histLvDebit = 0;

        histVouchers.forEach(v => {
            const amt = Number(v.amount);
            if (v.voucherType === 'RECEIPT') {
                if (v.category === 'LINE_VOUCHER') histLvCredit += amt;
                else if (v.category === 'LINE_INVESTMENT_VOUCHER') histInvestment += amt;
                else if (v.category === 'LINE_PLUS_VOUCHER') histLinePlus += amt;
                else if (v.category === 'EMPLOYEE_VOUCHER') histEmployeeReceipt += amt;
            } else if (v.voucherType === 'PAYMENT') {
                if (v.category === 'EXPENSE_VOUCHER') histExpenses += amt;
                else if (v.category === 'EMPLOYEE_VOUCHER') histEmployeePayment += amt;
                else if (v.category === 'LINE_RETURN_VOUCHER') histLineReturn += amt;
                else if (v.category === 'LINE_MINUS_VOUCHER') histLineMinus += amt;
                else if (v.category === 'LINE_VOUCHER') histLvDebit += amt;
            }
        });

        const histChitEntries = await this.prisma.chitEntry.findMany({
            where: {
                paidDate: { lt: parsedDate },
                chit: {
                    orgId: clientId,
                    lineNo: lineNumber.toString()
                }
            },
            select: {
                dueAmount: true
            }
        });
        const totalHistChits = histChitEntries.reduce((sum, e) => sum + (e.dueAmount || 0), 0);

        const totalHistCredit =
            totalHistCollections +
            histAccountPlus +
            totalHistInterestAmount +
            totalHistProcessingFee +
            histLvCredit +
            histInvestment +
            histLinePlus +
            histEmployeeReceipt;

        const totalHistDebit =
            histEmployeePayment +
            totalHistChits +
            histAccountMinus +
            totalHistLoanAmount +
            histExpenses +
            histLvDebit +
            histLineReturn +
            histLineMinus;

        const openingBalance = totalHistCredit - totalHistDebit;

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

        mappedCollections.forEach(col => {
            if (col.collectedAmount > 0) {
                dbPaidAccounts++;
                // Find corresponding account to check if loan maturity is exceeded as of selectedDateStr
                const acc = accounts.find(a => a.accountNo === col.accountNo);
                const isUpi = col.paymentMode === 'UPI';

                if (acc) {
                    const openTime = new Date(acc.openDate).getTime();
                    const overDueDays = acc.overDueDays ?? 100;
                    const maturityDate = new Date(openTime + overDueDays * 24 * 60 * 60 * 1000);
                    const maturityDateStr = toYYYYMMDD(maturityDate);

                    const isMaturityPassed = selectedDateStr > maturityDateStr;
                    if (isMaturityPassed) {
                        dbOverdueCollection += col.collectedAmount;
                        if (isUpi) dbOverdueCollectionUPI += col.collectedAmount;
                    } else {
                        dbCurrentCollection += col.collectedAmount;
                        if (isUpi) dbCurrentCollectionUPI += col.collectedAmount;
                    }
                } else {
                    dbCurrentCollection += col.collectedAmount;
                    if (isUpi) dbCurrentCollectionUPI += col.collectedAmount;
                }
            }
        });

        // 5. Compute Account States and Balances today - dateStr based!
        let dbCurrentAccounts = 0;
        let dbOverdueAccounts = 0;
        let dbUnpaidAccounts = 0;
        let dbCurrentBalance = 0;
        let dbOverdueBalance = 0;

        const activeLineAccounts = accounts.filter(acc => acc.status === 'ACTIVE');

        activeLineAccounts.forEach(acc => {
            // Calculate elapsed noOfDays dynamically as of selectedDateStr!
            const openTime = new Date(acc.openDate).getTime();
            const searchTime = new Date(selectedDateStr).getTime();
            const noOfDays = Math.max(0, Math.floor((searchTime - openTime) / (24 * 60 * 60 * 1000)));
            const overDueDays = acc.overDueDays ?? 100;
            const isOverdue = noOfDays > overDueDays;

            if (isOverdue) {
                dbOverdueAccounts++;
                dbOverdueBalance += acc.balanceAmount ?? 0;
            } else {
                dbCurrentAccounts++;
                dbCurrentBalance += acc.balanceAmount ?? 0;
            }

            // Check if this account has a payment collection entry today
            const paidToday = mappedCollections.some(col => col.accountNo === acc.accountNo && col.collectedAmount > 0);
            if (!paidToday) {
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

            const openTime = new Date(acc.openDate).getTime();
            const searchTime = new Date(selectedDateStr).getTime();
            const noOfDays = Math.max(0, Math.floor((searchTime - openTime) / (24 * 60 * 60 * 1000)));
            const overDueDays = acc.overDueDays ?? 100;
            const isOverdue = noOfDays > overDueDays;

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

        const currentCollectionList = mappedCollections.filter(col => {
            if (col.collectedAmount <= 0) return false;
            const acc = accounts.find(a => a.accountNo === col.accountNo);
            if (acc) {
                const openTime = new Date(acc.openDate).getTime();
                const overDueDays = acc.overDueDays ?? 100;
                const maturityDate = new Date(openTime + overDueDays * 24 * 60 * 60 * 1000);
                const maturityDateStr = toYYYYMMDD(maturityDate);
                const isMaturityPassed = selectedDateStr > maturityDateStr;
                return !isMaturityPassed;
            }
            return true;
        });

        const overdueCollectionList = mappedCollections.filter(col => {
            if (col.collectedAmount <= 0) return false;
            const acc = accounts.find(a => a.accountNo === col.accountNo);
            if (acc) {
                const openTime = new Date(acc.openDate).getTime();
                const overDueDays = acc.overDueDays ?? 100;
                const maturityDate = new Date(openTime + overDueDays * 24 * 60 * 60 * 1000);
                const maturityDateStr = toYYYYMMDD(maturityDate);
                const isMaturityPassed = selectedDateStr > maturityDateStr;
                return isMaturityPassed;
            }
            return false;
        });

        return {
            cashInHand,
            vouchers,
            chitFund: chitFundDetails,
            dbComputedValues,
            currentCollectionList,
            overdueCollectionList
        };
    }
}
