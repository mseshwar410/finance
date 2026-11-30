/// <reference types="jest" />
jest.mock('../database/prisma.service', () => ({ PrismaService: class { } }));

import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service';
import { ThittamService } from './thittam.service';

// Mirrors client/src/pages/thittam/Add.jsx calculatedSums
function computeAddJsxSummaries(values: any) {
    const totalCredit =
        (values.openingBalance || 0) +
        (values.currentCollection || 0) +
        (values.overdueCollection || 0) +
        (values.interestAmount || 0) +
        (values.processingFee || 0) +
        (values.lvCreditAmt || 0) +
        (values.lineInvestment || 0) +
        (values.linePlus || 0) +
        (values.employeeCreditAmt || 0);

    const totalDebit =
        (values.employeeDebitAmt || 0) +
        (values.chitFund || 0) +
        (values.totalLoanAmount || 0) +
        (values.expenses || 0) +
        (values.lvDebitAmount || 0) +
        (values.lineReturn || 0) +
        (values.lineMinus || 0) +
        (values.cashInHand || 0);

    const debitMinusCredit = totalDebit - totalCredit;
    const closingBalance = totalCredit - totalDebit;

    return { totalCredit, totalDebit, debitMinusCredit, closingBalance };
}

describe('ThittamService Previous Software Reconciliation', () => {
    let service: ThittamService;
    let prismaMock: any;

    beforeEach(async () => {
        prismaMock = {
            superAdmin: { findUnique: jest.fn() },
            client: { findFirst: jest.fn() },
            loanAccount: { findMany: jest.fn() },
            collection: { findMany: jest.fn(), aggregate: jest.fn() },
            cashInHand: { findUnique: jest.fn(), findFirst: jest.fn() },
            voucher: { findMany: jest.fn() },
            chitEntry: { findMany: jest.fn() },
            customer: { findMany: jest.fn() },
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ThittamService,
                { provide: PrismaService, useValue: prismaMock },
            ],
        }).compile();

        service = module.get<ThittamService>(ThittamService);
    });

    it('matches the 5-day test set (26-06-2026 to 30-06-2026) with zero variance', async () => {
        const fiveDayCases = [
            {
                date: '26-06-2026',
                prevCash: 11580,
                cashInHand: 11580,
                currentCol: 15000,
                overdueCol: 4000,
                loanPrincipal: 10000,
                interest: 2000,
                procFee: 300,
                lineInv: 46200,
                linePlus: 0,
                expenses: 55500,
                overdueAccMinus: 0,
                expectedTotalCredit: 79080,
                expectedTotalDebit: 79080,
            },
            {
                date: '27-06-2026',
                prevCash: 11580,
                cashInHand: 30500,
                currentCol: 13290,
                overdueCol: 12400,
                loanPrincipal: 25000,
                interest: 5000,
                procFee: 700,
                lineInv: 24800,
                linePlus: 0,
                expenses: 7270,
                overdueAccMinus: 0,
                expectedTotalCredit: 67770,
                expectedTotalDebit: 67770,
            },
            {
                date: '28-06-2026',
                prevCash: 30500,
                cashInHand: 30000,
                currentCol: 6300,
                overdueCol: 500,
                loanPrincipal: 0,
                interest: 0,
                procFee: 0,
                lineInv: 0,
                linePlus: 0,
                expenses: 7300,
                overdueAccMinus: 0,
                expectedTotalCredit: 37300,
                expectedTotalDebit: 37300,
            },
            {
                date: '29-06-2026',
                prevCash: 30000,
                cashInHand: 41390,
                currentCol: 37350,
                overdueCol: 11900,
                loanPrincipal: 120000,
                interest: 24400,
                procFee: 2700,
                lineInv: 103450,
                linePlus: 0,
                expenses: 24010,
                overdueAccMinus: 100, // Non-cash adjustment displayed, excluded from cash tally
                expectedTotalCredit: 209800,
                expectedTotalDebit: 209800,
            },
            {
                date: '30-06-2026',
                prevCash: 41390,
                cashInHand: 52830,
                currentCol: 15730,
                overdueCol: 7800,
                loanPrincipal: 15000,
                interest: 3000,
                procFee: 300,
                lineInv: 10900,
                linePlus: 400,
                expenses: 8690,
                overdueAccMinus: 0,
                expectedTotalCredit: 79520,
                expectedTotalDebit: 79520,
            },
        ];

        for (const tc of fiveDayCases) {
            const isoDate = tc.date.split('-').reverse().join('-');
            const parsedDt = new Date(`${isoDate}T00:00:00.000Z`);

            const currentAcc = {
                id: 1, accountNo: 101, lineNumber: 1,
                openDate: parsedDt, overDueDays: 100, status: 'ACTIVE', closedDate: null,
                loanAmount: tc.loanPrincipal, interestAmount: tc.interest, processingAmount: tc.procFee,
                balanceAmount: tc.loanPrincipal + tc.interest, customer: { name: 'Current' }, collections: [],
            };
            const overdueAcc = {
                id: 2, accountNo: 102, lineNumber: 1,
                openDate: new Date('2026-01-01T00:00:00.000Z'), overDueDays: 100,
                status: tc.overdueAccMinus > 0 ? 'CLOSED' : 'ACTIVE',
                closedDate: tc.overdueAccMinus > 0 ? parsedDt : null,
                loanAmount: 1000, interestAmount: 200, processingAmount: 0,
                balanceAmount: 0, customer: { name: 'Overdue' },
                collections: tc.overdueAccMinus > 0 ? [{ collectedAmount: 1200 - tc.overdueAccMinus }] : [],
            };

            const accounts = [];
            if (tc.loanPrincipal > 0) accounts.push(currentAcc);
            else accounts.push({ ...currentAcc, openDate: new Date('2026-06-01T00:00:00.000Z') });
            accounts.push(overdueAcc);

            const cols = [];
            if (tc.currentCol > 0) {
                cols.push({
                    id: 1, collectionDate: parsedDt, createdAt: parsedDt,
                    collectionAmount: tc.currentCol, collectedAmount: tc.currentCol,
                    balanceAmount: 0, paymentMode: 'CASH', loanAccount: accounts[0],
                });
            }
            if (tc.overdueCol > 0) {
                cols.push({
                    id: 2, collectionDate: parsedDt, createdAt: parsedDt,
                    collectionAmount: tc.overdueCol, collectedAmount: tc.overdueCol,
                    balanceAmount: 0, paymentMode: 'CASH', loanAccount: overdueAcc,
                });
            }

            const vouchers = [];
            if (tc.lineInv > 0) vouchers.push({ voucherType: 'RECEIPT', category: 'LINE_INVESTMENT_VOUCHER', amount: tc.lineInv });
            if (tc.linePlus > 0) vouchers.push({ voucherType: 'RECEIPT', category: 'LINE_PLUS_VOUCHER', amount: tc.linePlus });
            if (tc.expenses > 0) vouchers.push({ voucherType: 'PAYMENT', category: 'EXPENSE_VOUCHER', amount: tc.expenses });

            prismaMock.loanAccount.findMany.mockResolvedValueOnce(accounts);
            prismaMock.collection.findMany.mockResolvedValueOnce(cols);
            prismaMock.cashInHand.findUnique.mockResolvedValueOnce({ totalAmount: tc.cashInHand });
            prismaMock.cashInHand.findFirst.mockResolvedValueOnce({ totalAmount: tc.prevCash });
            prismaMock.voucher.findMany.mockResolvedValueOnce(vouchers);
            prismaMock.chitEntry.findMany.mockResolvedValueOnce([]);
            prismaMock.customer.findMany.mockResolvedValueOnce([]);

            const res = await service.getThittamReport(1, 1, tc.date);
            const sums = computeAddJsxSummaries(res.dbComputedValues);

            expect(res.dbComputedValues.openingBalance).toBe(tc.prevCash);
            expect(res.dbComputedValues.overdueAccountMinus).toBe(tc.overdueAccMinus);
            expect(sums.totalCredit).toBe(tc.expectedTotalCredit);
            expect(sums.totalDebit).toBe(tc.expectedTotalDebit);
            expect(sums.debitMinusCredit).toBe(0);
            expect(sums.closingBalance).toBe(0);
        }

        // Verify cumulative historical recalculation is completely eliminated
        expect(prismaMock.collection.aggregate).not.toHaveBeenCalled();
    });

    it('reconstructs historical Current Balance and Overdue Balance up to the selected date', async () => {
        const selectedDate = new Date('2026-11-01T00:00:00.000Z');

        // 1. Current active account opened Oct 1, totalLoan = 12000, paid up to Nov 1 = 1500 -> balance 10500 (even though live balanceAmount is 0)
        const accCurrent = {
            id: 1, accountNo: 101, lineNumber: 1,
            openDate: new Date('2026-10-01T00:00:00.000Z'), overDueDays: 100,
            status: 'ACTIVE', closedDate: null,
            loanAmount: 10000, interestAmount: 2000, processingAmount: 200,
            balanceAmount: 0, customer: { name: 'Current' },
            collections: [{ collectedAmount: 1000 }, { collectedAmount: 500 }],
        };

        // 2. Overdue account opened Jun 1, closed AFTER Nov 1 (Nov 15) -> still ACTIVE & OVERDUE on Nov 1! totalLoan = 6000, paid = 2000 -> balance 4000
        const accClosedLater = {
            id: 2, accountNo: 102, lineNumber: 1,
            openDate: new Date('2026-06-01T00:00:00.000Z'), overDueDays: 100,
            status: 'CLOSED', closedDate: new Date('2026-11-15T00:00:00.000Z'),
            loanAmount: 5000, interestAmount: 1000, processingAmount: 100,
            balanceAmount: 0, customer: { name: 'Closed Later' },
            collections: [{ collectedAmount: 2000 }],
        };

        // 3. Account opened AFTER Nov 1 (Nov 10) -> excluded from Nov 1 snapshot
        const accOpenedLater = {
            id: 3, accountNo: 103, lineNumber: 1,
            openDate: new Date('2026-11-10T00:00:00.000Z'), overDueDays: 100,
            status: 'ACTIVE', closedDate: null,
            loanAmount: 8000, interestAmount: 1600, processingAmount: 150,
            balanceAmount: 9600, customer: { name: 'Opened Later' },
            collections: [],
        };

        // 4. Account closed ON Nov 1 -> excluded from end-of-day active balances on Nov 1
        const accClosedOnDay = {
            id: 4, accountNo: 104, lineNumber: 1,
            openDate: new Date('2026-05-01T00:00:00.000Z'), overDueDays: 100,
            status: 'CLOSED', closedDate: selectedDate,
            loanAmount: 4000, interestAmount: 800, processingAmount: 80,
            balanceAmount: 0, customer: { name: 'Closed Nov 1' },
            collections: [{ collectedAmount: 4800 }],
        };

        prismaMock.loanAccount.findMany.mockResolvedValueOnce([accCurrent, accClosedLater, accOpenedLater, accClosedOnDay]);
        prismaMock.collection.findMany.mockResolvedValueOnce([
            {
                id: 11, loanAccountId: 1, collectionDate: selectedDate, createdAt: selectedDate,
                collectionAmount: 500, collectedAmount: 500, balanceAmount: 10500,
                paymentMode: 'CASH', loanAccount: accCurrent,
            },
        ]);
        prismaMock.cashInHand.findUnique.mockResolvedValueOnce(null);
        prismaMock.cashInHand.findFirst.mockResolvedValueOnce(null);
        prismaMock.voucher.findMany.mockResolvedValueOnce([]);
        prismaMock.chitEntry.findMany.mockResolvedValueOnce([]);
        prismaMock.customer.findMany.mockResolvedValueOnce([]);

        const res = await service.getThittamReport(1, 1, '01-11-2026');
        const v = res.dbComputedValues;

        expect(v.currentAccounts).toBe(1);
        expect(v.overdueAccounts).toBe(1);
        expect(v.currentBalance).toBe(10500);
        expect(v.overdueBalance).toBe(4000);
        expect(v.unpaidAccounts).toBe(1); // accClosedLater had no payment on Nov 1
    });
});
