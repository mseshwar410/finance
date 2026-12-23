import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';

function toISTDateParts(d: Date) {
    const istTime = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
    return {
        year: istTime.getUTCFullYear(),
        month: istTime.getUTCMonth(),
        day: istTime.getUTCDate()
    };
}

function toISTMidnightUTC(d: Date) {
    const { year, month, day } = toISTDateParts(d);
    return new Date(Date.UTC(year, month, day));
}

@Injectable()
export class AccountsService {
    private static activeImports = new Set<string>();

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

    async checkCustomer(customerCode: string, clientId: number) {
        let finalCustomerCode = customerCode;
        if (/^\d+$/.test(customerCode)) {
            const client = await this.prisma.client.findUnique({
                where: { id: clientId }
            });
            const prefix = client?.uniqueCode || 'CUST';
            const padded = customerCode.padStart(4, '0');
            finalCustomerCode = `${prefix}${padded}`;
        }

        const customer = await this.prisma.customer.findFirst({
            where: {
                customerCode: finalCustomerCode,
                clientId,
                status: 'ACTIVE'
            }
        });

        if (!customer) {
            throw new NotFoundException('Customer ID not found.');
        }

        return {
            customerCode: customer.customerCode,
            name: customer.name,
            phone: customer.mobileNumber || customer.phone,
            address: customer.address,
            creditLimit: customer.creditLimit || 0
        };
    }

    async updateCustomerCreditLimit(customerCode: string, creditLimit: number, superAdminId?: number) {
        const customer = await this.prisma.customer.findFirst({
            where: {
                OR: [
                    { customerCode },
                    ...(Number.isInteger(Number(customerCode)) ? [{ id: Number(customerCode) }] : [])
                ]
            }
        });

        if (!customer) {
            throw new NotFoundException('Customer not found');
        }

        const updated = await this.prisma.customer.update({
            where: { id: customer.id },
            data: {
                creditLimit,
                updatedBy: superAdminId ?? null
            }
        });

        return {
            customerCode: updated.customerCode,
            creditLimit: updated.creditLimit || 0,
            success: true
        };
    }

    async checkAvailability(accountNo: string, clientId: number, lineNumber?: number) {
        const numVal = Number.parseInt(accountNo, 10);
        const searchAccNo = !isNaN(numVal) ? numVal : 0;

        const whereClause: any = {
            accountNo: searchAccNo,
            clientId,
            status: 'ACTIVE'
        };

        if (lineNumber !== undefined) {
            whereClause.lineNumber = lineNumber;
        }

        const activeAccount = await this.prisma.loanAccount.findFirst({
            where: whereClause
        });

        if (activeAccount) {
            return {
                available: false,
                active: true,
                message: 'This user already has an active account.'
            };
        }

        return {
            available: true,
            active: false,
            message: 'Available'
        };
    }

    async searchActiveAccount(accountNo: string, clientId: number, lineNumber?: number) {
        const numVal = Number.parseInt(accountNo, 10);
        const searchAccNo = !isNaN(numVal) ? numVal : 0;

        const whereClause: any = {
            accountNo: searchAccNo,
            clientId
        };

        if (lineNumber !== undefined) {
            whereClause.lineNumber = lineNumber;
        }

        const account = await this.prisma.loanAccount.findFirst({
            where: whereClause,
            orderBy: {
                createdAt: 'desc'
            },
            include: {
                customer: true,
                collections: true,
                renewedToHistory: {
                    include: {
                        newLoanAccount: true
                    }
                },
                renewedFromHistory: {
                    include: {
                        previousLoanAccount: true
                    }
                }
            }
        });

        if (!account) {
            throw new NotFoundException('Account Number not found.');
        }

        const collections = account.collections || [];
        const paidAmount = collections.reduce((sum, col) => sum + col.collectedAmount, 0);
        const paidDues = collections.filter(col => col.collectedAmount > 0).length;

        // Calculate current week collections (Sunday to Saturday/Monday)
        const today = new Date();
        const dayOfWeek = today.getDay(); // 0 is Sunday, 1 is Monday, ..., 6 is Saturday
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - dayOfWeek);
        startOfWeek.setHours(0, 0, 0, 0);

        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 8);

        const weeklyCollections = collections
            .filter(col => {
                const cDate = new Date(col.collectionDate);
                return cDate >= startOfWeek && cDate < endOfWeek && !col.deletedAt;
            })
            .map(col => ({
                date: new Date(col.collectionDate).toISOString().split('T')[0],
                amount: col.collectedAmount
            }));

        return {
            id: account.id,
            accountNo: account.accountNo,
            customerCode: account.customerCode,
            customerId: account.customer.id,
            customerName: account.customer.name,
            address: account.customer.address,
            phone: account.customer.mobileNumber || account.customer.phone,
            guarantorCode: account.customer.guarantorCode,
            creditLimit: account.customer.creditLimit || 0,
            lineNumber: account.lineNumber,
            loanAmount: account.loanAmount,
            interestAmount: account.interestAmount,
            processingAmount: account.processingAmount,
            noOfDue: account.noOfDue,
            dueAmount: account.dueAmount,
            previousCustomerAcNo: account.previousCustomerAcNo,
            paidAmount,
            paidDues,
            status: account.status,
            openDate: account.openDate,
            loanType: account.loanType,
            weeklyDay: account.weeklyDay,
            balanceAmount: account.balanceAmount,
            noOfDays: account.noOfDays ?? 0,
            overDueDays: account.overDueDays,
            renewedFromHistory: account.renewedFromHistory || [],
            renewedToHistory: account.renewedToHistory || [],
            weeklyCollections
        };
    }

    async getLineViewReport(
        clientId: number,
        lineNumber: number,
        repType: string,
        fromRange?: number,
        toRange?: number
    ) {
        // Fetch all active accounts for this line and client
        const accounts = await this.prisma.loanAccount.findMany({
            where: {
                clientId,
                lineNumber,
                status: 'ACTIVE',
                deletedAt: null
            },
            include: {
                customer: true,
                collections: {
                    orderBy: {
                        collectionDate: 'desc'
                    }
                }
            }
        });

        const today = new Date();
        const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        const getDaysDiff = (d1: Date, d2: Date) => {
            const date1 = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate());
            const date2 = new Date(d2.getFullYear(), d2.getMonth(), d2.getDate());
            const diffTime = date2.getTime() - date1.getTime();
            return Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
        };

        const getDueEndDate = (openDate: Date, overDueDays: number) => {
            const date = new Date(openDate);
            date.setDate(date.getDate() + overDueDays);
            return date;
        };

        const reportData = accounts.map(acc => {
            const totalPaid = acc.collections.reduce((sum, col) => sum + col.collectedAmount, 0);
            const paidDues = acc.collections.filter(col => col.collectedAmount > 0).length;
            const amtBal = acc.loanAmount + acc.interestAmount - totalPaid;

            // Find last payment date (most recent collection where collectedAmount > 0)
            const lastPayment = acc.collections.find(col => col.collectedAmount > 0);
            const lastPaidDate = lastPayment ? new Date(lastPayment.collectionDate) : null;

            // Days since opened to today
            const daysOpened = getDaysDiff(new Date(acc.openDate), startOfToday);

            // Missed days: since last paid date to today. If no payment has been made yet, it's since openDate.
            const missedDays = getDaysDiff(lastPaidDate || new Date(acc.openDate), startOfToday);

            // Due end date: openDate + overDueDays
            const dueEndDate = getDueEndDate(new Date(acc.openDate), acc.overDueDays);

            return {
                id: acc.id,
                customerId: acc.customer.id,
                customerCode: acc.customerCode,
                accountNo: acc.accountNo,
                customerName: acc.customer.name,
                mobile: acc.customer.mobileNumber || acc.customer.phone || '',
                address: acc.customer.address || '',
                area: acc.customer.area || '',
                openDate: acc.openDate,
                loanAmount: acc.loanAmount,
                interestAmount: acc.interestAmount,
                paidDues,
                days: daysOpened,
                amtPaid: totalPaid,
                amtBal,
                lPay: lastPaidDate,
                mDays: missedDays,
                overDueDays: acc.overDueDays,
                dueEndDate
            };
        });

        // Filter based on repType
        const filteredData = reportData.filter(row => {
            if (repType === 'CURRENTDUE LIST' || repType === 'CURRENT') {
                return row.days <= row.overDueDays;
            }
            if (repType === 'OVERDUE LIST' || repType === 'OVERDUE') {
                return row.days > row.overDueDays;
            }
            if (repType === 'DUE END LIST(TODAY)' || repType === 'DUE_END') {
                const end = new Date(row.dueEndDate);
                return (
                    end.getFullYear() === startOfToday.getFullYear() &&
                    end.getMonth() === startOfToday.getMonth() &&
                    end.getDate() === startOfToday.getDate()
                );
            }
            if (repType === 'DUE MISSED LIST' || repType === 'DUE_MISSED') {
                if (fromRange !== undefined && toRange !== undefined) {
                    return row.mDays >= fromRange && row.mDays <= toRange;
                }
                return true;
            }
            if (repType === 'CUSTOM LIST' || repType === 'CUSTOM') {
                if (fromRange !== undefined && toRange !== undefined) {
                    return row.days >= fromRange && row.days <= toRange;
                }
                return true;
            }
            // default is 'ALL LIST' / 'ALL'
            return true;
        });

        // Sort by accountNo numerically
        filteredData.sort((a, b) => {
            const numA = typeof a.accountNo === 'number' ? a.accountNo : Number.parseInt(a.accountNo, 10);
            const numB = typeof b.accountNo === 'number' ? b.accountNo : Number.parseInt(b.accountNo, 10);
            if (!isNaN(numA) && !isNaN(numB)) {
                return numA - numB;
            }
            return String(a.accountNo).localeCompare(String(b.accountNo));
        });

        return filteredData;
    }

    async closeAccount(
        clientId: number,
        accountId: number,
        superAdminId?: number,
        discount?: number,
        penalty?: number,
        customClosedDate?: string
    ) {
        const account = await this.prisma.loanAccount.findFirst({
            where: {
                id: accountId,
                clientId,
                status: 'ACTIVE'
            }
        });

        if (!account) {
            throw new NotFoundException('Active account not found.');
        }

        const closedDate = customClosedDate
            ? toISTMidnightUTC(new Date(customClosedDate))
            : toISTMidnightUTC(new Date());
        const d1 = new Date(account.openDate);
        const d2 = closedDate;
        const diffTime = d2.getTime() - d1.getTime();
        const noOfDays = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));

        return this.prisma.loanAccount.update({
            where: { id: accountId },
            data: {
                status: 'CLOSED',
                closedDate,
                noOfDays,
                discount: discount !== undefined && discount !== null ? discount : null,
                penalty: penalty !== undefined && penalty !== null ? penalty : null,
                updatedBy: superAdminId ?? null
            }
        });
    }

    async reopenAccount(
        clientId: number,
        accountId: number,
        superAdminId?: number
    ) {
        const account = await this.prisma.loanAccount.findFirst({
            where: {
                id: accountId,
                clientId,
                status: 'CLOSED'
            },
            include: {
                customer: true,
                collections: {
                    orderBy: { collectionDate: 'asc' }
                },
                renewedToHistory: {
                    select: { id: true }
                }
            }
        });

        if (!account) {
            throw new NotFoundException('Closed account not found or already active.');
        }

        if (account.renewedToHistory && account.renewedToHistory.length > 0) {
            throw new BadRequestException('Cannot reopen an account that has already been renewed.');
        }

        const existingActive = await this.prisma.loanAccount.findFirst({
            where: {
                clientId,
                lineNumber: account.lineNumber,
                accountNo: account.accountNo,
                status: 'ACTIVE',
                id: { not: accountId }
            },
            select: { id: true }
        });

        if (existingActive) {
            throw new BadRequestException('Cannot reopen: an active account already exists for this account number.');
        }

        const todayISTMidnight = toISTMidnightUTC(new Date());
        const d1 = new Date(account.openDate);
        const diffTime = todayISTMidnight.getTime() - d1.getTime();
        const noOfDays = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));

        const totalPaid = account.collections.reduce((sum, col) => sum + (col.collectedAmount || 0), 0);
        const totalLoan = (account.loanAmount || 0) + (account.interestAmount || 0);
        const balanceAmount = Math.max(0, totalLoan - totalPaid);

        return this.prisma.loanAccount.update({
            where: { id: accountId },
            data: {
                status: 'ACTIVE',
                closedDate: null,
                discount: null,
                penalty: null,
                noOfDays,
                paidAmount: totalPaid,
                balanceAmount,
                updatedBy: superAdminId ?? null
            },
            include: {
                customer: true,
                collections: true
            }
        });
    }

    async searchDetails(clientId: number, type: string, query: string, lineNumber?: number) {
        const whereClause: any = { clientId };

        if (lineNumber !== undefined && !isNaN(lineNumber)) {
            whereClause.lineNumber = lineNumber;
        }

        if (type === 'accountNo') {
            const numVal = Number.parseInt(query, 10);
            const normalizedQuery = !isNaN(numVal) ? numVal : 0;
            whereClause.accountNo = normalizedQuery;
        } else if (type === 'customerId') {
            whereClause.customerCode = { contains: query };
        } else if (type === 'mobileNumber') {
            whereClause.customer = {
                OR: [{ phone: { contains: query } }, { mobileNumber: { contains: query } }]
            };
        } else {
            throw new BadRequestException('Invalid search type');
        }

        const accounts = await this.prisma.loanAccount.findMany({
            where: whereClause,
            include: {
                customer: true,
                collections: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        return accounts.map(account => {
            const collections = (account as any).collections || [];
            const paidAmount = collections.reduce((sum, col) => sum + col.collectedAmount, 0);
            const paidDues = collections.filter(col => col.collectedAmount > 0).length;
            const totalLoan = account.loanAmount + account.interestAmount;
            const balance = totalLoan - paidAmount;

            return {
                id: account.id,
                accountNo: account.accountNo,
                customerCode: account.customerCode,
                customerId: account.customer.id,
                customerName: account.customer.name,
                phone: account.customer.mobileNumber || account.customer.phone || 'N/A',
                creditLimit: account.customer.creditLimit || 0,
                lineNumber: account.lineNumber,
                loanAmount: account.loanAmount,
                interestAmount: account.interestAmount,
                noOfDue: account.noOfDue,
                dueAmount: account.dueAmount,
                paidAmount,
                paidDues,
                balance,
                status: account.status,
                openDate: account.openDate,
                closeDate: account?.closedDate,
                loanType: account.loanType,
                weeklyDay: account.weeklyDay,
                noOfDays: account.noOfDays ?? 0,
                collections: collections.map(c => ({
                    id: c.id,
                    collectionDate: c.collectionDate,
                    collectedAmount: c.collectedAmount,
                    cashAmount: c.cashAmount ?? 0,
                    upiAmount: c.upiAmount ?? 0,
                    paymentMode: c.paymentMode
                }))
            };
        });
    }

    async create(clientId: number, data: CreateAccountDto, superAdminId?: number) {
        let finalCustomerCode = data.customerCode;
        if (/^\d+$/.test(data.customerCode)) {
            const client = await this.prisma.client.findUnique({
                where: { id: clientId }
            });
            const prefix = client?.uniqueCode || 'CUST';
            const padded = data.customerCode.padStart(4, '0');
            finalCustomerCode = `${prefix}${padded}`;
        }

        // 1. Verify customer exists
        const customer = await this.prisma.customer.findFirst({
            where: {
                customerCode: finalCustomerCode,
                clientId,
                status: 'ACTIVE'
            }
        });

        if (!customer) {
            throw new BadRequestException('Customer ID not found.');
        }

        // 2. Validate financial limits
        if (data.interestAmount > data.loanAmount) {
            throw new BadRequestException('Interest amount cannot exceed loan amount.');
        }

        if (data.processingAmount > data.interestAmount) {
            throw new BadRequestException('Processing amount cannot exceed interest amount.');
        }

        const totalAmount = data.loanAmount + data.interestAmount;
        const creditLimit = customer.creditLimit || 0;
        if (totalAmount > creditLimit) {
            throw new BadRequestException('Amount exceeds customer credit limit.');
        }

        // 3. Determine accountNo
        const numVal = Number.parseInt(data.enteredAccountNo, 10);
        if (isNaN(numVal) || numVal < 1 || numVal > 999) {
            throw new BadRequestException('Account number must be between 1 and 999.');
        }
        const accountNo = numVal;

        // 4. Parse open date (supports both YYYY-MM-DD from mobile and DD-MM-YYYY from web/modal)
        let parsedOpenDate: Date;
        const cleanOpenStr = String(data.openDate || '').trim().split('T')[0];
        const parts = cleanOpenStr.split(/[-/]/);
        if (parts.length === 3 && parts[0].length === 4) {
            const year = Number.parseInt(parts[0], 10);
            const month = Number.parseInt(parts[1], 10) - 1;
            const day = Number.parseInt(parts[2], 10);
            parsedOpenDate = new Date(Date.UTC(year, month, day));
        } else if (parts.length === 3 && parts[2].length === 4) {
            const day = Number.parseInt(parts[0], 10);
            const month = Number.parseInt(parts[1], 10) - 1;
            const year = Number.parseInt(parts[2], 10);
            parsedOpenDate = new Date(Date.UTC(year, month, day));
        } else {
            const temp = new Date(data.openDate);
            if (isNaN(temp.getTime())) {
                throw new BadRequestException('Invalid open date format.');
            }
            parsedOpenDate = toISTMidnightUTC(temp);
        }

        if (isNaN(parsedOpenDate.getTime())) {
            throw new BadRequestException('Invalid open date format.');
        }

        const todayISTMidnight = toISTMidnightUTC(new Date());
        if (parsedOpenDate > todayISTMidnight) {
            throw new BadRequestException('Open Date cannot be in the future.');
        }

        // 5. Use transaction to process renewal and creation
        return this.prisma.executeTransaction(
            async tx => {
                // Determine previous account for renewal linking
                let previousAccount: any = null;
                if (data.previousCustomerAcNo) {
                    const prevNo = Number.parseInt(String(data.previousCustomerAcNo).trim(), 10);
                    if (!isNaN(prevNo)) {
                        previousAccount = await tx.loanAccount.findFirst({
                            where: {
                                clientId,
                                lineNumber: data.lineNumber,
                                accountNo: prevNo,
                                ...(finalCustomerCode ? { customerCode: finalCustomerCode } : {})
                            },
                            orderBy: { id: 'desc' }
                        });
                        if (!previousAccount) {
                            previousAccount = await tx.loanAccount.findFirst({
                                where: {
                                    clientId,
                                    lineNumber: data.lineNumber,
                                    accountNo: prevNo
                                },
                                orderBy: { id: 'desc' }
                            });
                        }
                    }
                }

                // Check for duplicate active loan accounts
                const existingActive = await tx.loanAccount.findFirst({
                    where: {
                        clientId,
                        lineNumber: data.lineNumber,
                        accountNo,
                        status: 'ACTIVE'
                    }
                });

                if (!previousAccount && existingActive && data.accountType === 'RENEWAL') {
                    previousAccount = existingActive;
                }

                if (existingActive) {
                    // If it is a RENEWAL, we can mark the old one as RENEWED, so we don't throw duplicate error
                    if (data.accountType === 'RENEWAL') {
                        await tx.loanAccount.update({
                            where: { id: existingActive.id },
                            data: {
                                status: 'RENEWED',
                                closedDate: parsedOpenDate,
                                updatedBy: superAdminId ?? null
                            }
                        });
                    } else {
                        throw new BadRequestException('Account Number already exists.');
                    }
                }

                if (data.accountType === 'RENEWAL' && previousAccount && previousAccount.id !== existingActive?.id) {
                    if (previousAccount.status === 'RENEWED') {
                        throw new BadRequestException('This account has already been renewed.');
                    }
                    if (previousAccount.closedDate) {
                        const prevClosedMidnight = toISTMidnightUTC(new Date(previousAccount.closedDate));
                        if (parsedOpenDate < prevClosedMidnight) {
                            throw new BadRequestException('Renewal open date cannot be earlier than the account closure date.');
                        }
                    }
                    if (previousAccount.status === 'CLOSED') {
                        await tx.loanAccount.update({
                            where: { id: previousAccount.id },
                            data: {
                                status: 'RENEWED',
                                updatedBy: superAdminId ?? null
                            }
                        });
                    }
                }

                // Determine collection order (prioritize manual collectionOrderNo if provided)
                let targetOrder = 0;
                const parsedManualOrder = data.collectionOrderNo
                    ? Number.parseInt(String(data.collectionOrderNo).trim(), 10)
                    : NaN;

                if (!isNaN(parsedManualOrder) && parsedManualOrder >= 0) {
                    targetOrder = parsedManualOrder;
                    // Shift subsequent active accounts in this line to make room at targetOrder
                    await tx.loanAccount.updateMany({
                        where: {
                            clientId,
                            lineNumber: data.lineNumber,
                            status: 'ACTIVE',
                            collectionOrder: {
                                gte: targetOrder
                            }
                        },
                        data: {
                            collectionOrder: {
                                increment: 1
                            }
                        }
                    });
                } else if (data.accountType === 'RENEWAL' && existingActive) {
                    targetOrder = existingActive.collectionOrder;
                } else {
                    // Put it at the end
                    const maxAcc = await tx.loanAccount.findFirst({
                        where: {
                            clientId,
                            lineNumber: data.lineNumber,
                            status: 'ACTIVE'
                        },
                        orderBy: {
                            collectionOrder: 'desc'
                        }
                    });
                    targetOrder = maxAcc ? maxAcc.collectionOrder + 1 : 0;
                }

                // Create new loan account
                const newAccount = await tx.loanAccount.create({
                    data: {
                        clientId,
                        customerCode: finalCustomerCode,
                        accountType: data.accountType,
                        lineNumber: data.lineNumber,
                        openDate: parsedOpenDate,
                        accountNo,
                        loanAmount: data.loanAmount,
                        interestAmount: data.interestAmount,
                        processingAmount: data.processingAmount,
                        noOfDue: data.noOfDue,
                        dueAmount: data.dueAmount,
                        overDueDays: data.overDueDays,
                        previousCustomerAcNo: data.previousCustomerAcNo || null,
                        collectionOrder: targetOrder,
                        status: 'ACTIVE',
                        paidAmount: 0,
                        balanceAmount: data.loanAmount + data.interestAmount,
                        loanType: data.loanType || 'Daily',
                        weeklyDay: (data.loanType || 'Daily') === 'Weekly' ? data.weeklyDay || null : null,
                        createdBy: superAdminId ?? null,
                        updatedBy: superAdminId ?? null
                    }
                });

                // Write renewal history if renewal
                if ((data.accountType === 'RENEWAL' || data.previousCustomerAcNo) && previousAccount) {
                    await tx.loanRenewalHistory.create({
                        data: {
                            previousAccountId: previousAccount.id,
                            newAccountId: newAccount.id,
                            renewalDate: parsedOpenDate,
                            remarks: `Renewed from Account No: ${previousAccount.accountNo} to ${newAccount.accountNo}`
                        }
                    });
                }

                return newAccount;
            },
            {
                isolationLevel: 'Serializable'
            }
        );
    }

    async findAll(clientId: number, status?: string, lineNumber?: number, fromDate?: string, toDate?: string) {
        const whereClause: any = { clientId };
        if (lineNumber !== undefined && !isNaN(lineNumber)) {
            whereClause.lineNumber = lineNumber;
        }

        const parseUtcDayBoundary = (raw?: string, endOfDay = false): Date | null => {
            if (!raw || raw.trim() === '') return null;
            const clean = raw.trim().split('T')[0];
            const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
            if (isoMatch) {
                const y = Number(isoMatch[1]);
                const m = Number(isoMatch[2]) - 1;
                const d = Number(isoMatch[3]);
                return endOfDay
                    ? new Date(Date.UTC(y, m, d, 23, 59, 59, 999))
                    : new Date(Date.UTC(y, m, d, 0, 0, 0, 0));
            }
            const parsed = new Date(raw);
            if (isNaN(parsed.getTime())) return null;
            if (endOfDay) parsed.setUTCHours(23, 59, 59, 999);
            else parsed.setUTCHours(0, 0, 0, 0);
            return parsed;
        };

        const validFrom = parseUtcDayBoundary(fromDate, false);
        const validTo = parseUtcDayBoundary(toDate, true);
        const hasDateRange = Boolean(validFrom || validTo);

        const dateRangeFilter: any = {};
        if (validFrom) dateRangeFilter.gte = validFrom;
        if (validTo) dateRangeFilter.lte = validTo;

        if (status === 'CLOSED') {
            whereClause.status = { in: ['CLOSED', 'RENEWED'] };
            if (hasDateRange) {
                whereClause.OR = [
                    { closedDate: dateRangeFilter },
                    {
                        status: 'RENEWED',
                        renewedToHistory: {
                            some: {
                                renewalDate: dateRangeFilter
                            }
                        }
                    }
                ];
            }
        } else if (status === 'RENEWED') {
            const baseWhere: any = { clientId, deletedAt: null };
            if (lineNumber !== undefined && !isNaN(lineNumber)) {
                baseWhere.lineNumber = lineNumber;
            }

            const closedWhere: any = {
                ...baseWhere,
                status: { in: ['CLOSED', 'RENEWED'] },
            };
            if (hasDateRange) {
                closedWhere.OR = [
                    { closedDate: dateRangeFilter },
                    {
                        status: 'RENEWED',
                        renewedToHistory: {
                            some: {
                                renewalDate: dateRangeFilter,
                            },
                        },
                    },
                ];
            }

            const openedWhere: any = {
                ...baseWhere,
                ...(hasDateRange ? { openDate: dateRangeFilter } : {}),
            };

            const [closedAccounts, openedAccounts] = await Promise.all([
                this.prisma.loanAccount.findMany({
                    where: closedWhere,
                    include: {
                        customer: true,
                        collections: true,
                        renewedToHistory: {
                            include: {
                                newLoanAccount: true,
                            },
                        },
                        renewedFromHistory: {
                            include: {
                                previousLoanAccount: true,
                            },
                        },
                    },
                    orderBy: [{ collectionOrder: 'asc' }, { accountNo: 'asc' }],
                }),
                this.prisma.loanAccount.findMany({
                    where: openedWhere,
                    select: {
                        id: true,
                        customerCode: true,
                        accountNo: true,
                        openDate: true,
                    },
                }),
            ]);

            const openedByCustomerAccount = new Map<string, { id: number; openDate: Date }[]>();
            for (const opened of openedAccounts) {
                const key = `${String(opened.customerCode || '').trim().toUpperCase()}::${opened.accountNo}`;
                const list = openedByCustomerAccount.get(key) || [];
                list.push({ id: opened.id, openDate: new Date(opened.openDate) });
                openedByCustomerAccount.set(key, list);
            }

            const toDayKey = (d?: Date | null) => (d ? new Date(d).toISOString().split('T')[0] : '');

            return closedAccounts.map((acc) => {
                const key = `${String(acc.customerCode || '').trim().toUpperCase()}::${acc.accountNo}`;
                const matchingOpened = openedByCustomerAccount.get(key) || [];
                const closedDay = toDayKey(acc.closedDate || acc.openDate);

                const isReopened = matchingOpened.some((opened) => {
                    if (opened.id === acc.id) return false;
                    const openedDay = toDayKey(opened.openDate);
                    if (openedDay > closedDay) return true;
                    if (openedDay === closedDay && opened.id > acc.id) return true;
                    return false;
                });

                return {
                    ...acc,
                    originalStatus: acc.status,
                    isReopened,
                    status: isReopened ? 'ACTIVE' : 'CLOSED',
                };
            });
        } else if (status === 'ACTIVE') {
            if (hasDateRange) {
                whereClause.status = { in: ['ACTIVE', 'RENEWED'] };
                whereClause.openDate = dateRangeFilter;
            } else {
                whereClause.status = 'ACTIVE';
            }
        } else {
            if (status) {
                whereClause.status = status;
            }
            if (hasDateRange) {
                whereClause.openDate = dateRangeFilter;
            }
        }

        const accounts = await this.prisma.loanAccount.findMany({
            where: whereClause,
            include: {
                customer: true,
                collections: true,
                renewedToHistory: {
                    include: {
                        newLoanAccount: true
                    }
                },
                renewedFromHistory: {
                    include: {
                        previousLoanAccount: true
                    }
                }
            },
            orderBy: [{ collectionOrder: 'asc' }, { accountNo: 'asc' }]
        });

        if (status === 'CLOSED' && hasDateRange) {
            return accounts.map((acc) => ({
                ...acc,
                originalStatus: acc.status,
                status: 'CLOSED',
            }));
        }

        return accounts;
    }

    async getNextAccountNumber(clientId: number, lineNumber: number) {
        // Query only ACTIVE accounts on this line
        const accounts = await this.prisma.loanAccount.findMany({
            where: {
                clientId,
                lineNumber,
                status: 'ACTIVE'
            },
            select: {
                accountNo: true
            }
        });

        let maxVal = 0;
        for (const acc of accounts) {
            const numVal = acc.accountNo;
            if (!Number.isNaN(numVal) && numVal > maxVal) {
                maxVal = numVal;
            }
        }

        const nextAccountNo = String(maxVal + 1);
        return nextAccountNo;
    }

    async findOne(clientId: number, accountId: number) {
        const account = await this.prisma.loanAccount.findFirst({
            where: {
                id: accountId,
                clientId
            },
            include: {
                customer: true
            }
        });

        if (!account) {
            throw new NotFoundException('Account not found.');
        }

        return account;
    }

    async update(clientId: number, accountId: number, data: UpdateAccountDto, superAdminId?: number) {
        const existingAccount = await this.prisma.loanAccount.findFirst({
            where: {
                id: accountId,
                clientId
            }
        });

        if (!existingAccount) {
            throw new NotFoundException('Account not found.');
        }

        if (existingAccount.status !== 'ACTIVE') {
            throw new BadRequestException('Only active accounts can be edited.');
        }

        const updateData: any = {};

        if (data.accountNo !== undefined && data.accountNo !== null) {
            const numVal = Number.parseInt(data.accountNo, 10);
            if (isNaN(numVal) || numVal < 1 || numVal > 999) {
                throw new BadRequestException('Account number must be between 1 and 999.');
            }
            const normalizedAccNo = numVal;

            if (normalizedAccNo !== existingAccount.accountNo) {
                const duplicate = await this.prisma.loanAccount.findFirst({
                    where: {
                        clientId,
                        lineNumber: existingAccount.lineNumber,
                        accountNo: normalizedAccNo,
                        status: 'ACTIVE',
                        id: { not: accountId }
                    }
                });
                if (duplicate) {
                    throw new BadRequestException('Account Number already exists.');
                }
                updateData.accountNo = normalizedAccNo;
            }
        }

        if (data.loanAmount !== undefined && data.loanAmount !== null) {
            updateData.loanAmount = data.loanAmount;
        }

        if (data.interestAmount !== undefined && data.interestAmount !== null) {
            updateData.interestAmount = data.interestAmount;
        }

        if (data.noOfDue !== undefined && data.noOfDue !== null) {
            updateData.noOfDue = data.noOfDue;
        }

        if (data.dueAmount !== undefined && data.dueAmount !== null) {
            updateData.dueAmount = data.dueAmount;
        }

        if (data.processingAmount !== undefined && data.processingAmount !== null) {
            updateData.processingAmount = data.processingAmount;
        }

        if (data.overDueDays !== undefined && data.overDueDays !== null) {
            updateData.overDueDays = data.overDueDays;
        }

        if (data.previousCustomerAcNo !== undefined) {
            updateData.previousCustomerAcNo = data.previousCustomerAcNo || null;
        }

        if (data.loanType !== undefined && data.loanType !== null) {
            updateData.loanType = data.loanType;
            if (data.loanType !== 'Weekly') {
                updateData.weeklyDay = null;
            }
        }

        if (data.weeklyDay !== undefined) {
            const effectiveLoanType = updateData.loanType ?? existingAccount.loanType;
            updateData.weeklyDay = effectiveLoanType === 'Weekly' ? data.weeklyDay || null : null;
        }

        // Recalculate balanceAmount if loanAmount or interestAmount changed
        if (updateData.loanAmount !== undefined || updateData.interestAmount !== undefined) {
            const loanAmount = updateData.loanAmount !== undefined ? updateData.loanAmount : existingAccount.loanAmount;
            const interestAmount =
                updateData.interestAmount !== undefined ? updateData.interestAmount : existingAccount.interestAmount;
            const totalLoan = loanAmount + interestAmount;
            updateData.balanceAmount = totalLoan - existingAccount.paidAmount;
        }

        return this.prisma.executeTransaction(
            async tx => {
                const updatedAccount = await tx.loanAccount.update({
                    where: { id: accountId },
                    data: {
                        ...updateData,
                        updatedBy: superAdminId ?? null
                    }
                });

                // If balanceAmount or totalLoan changed, update all collection balances
                if (updateData.loanAmount !== undefined || updateData.interestAmount !== undefined) {
                    const collections = await tx.collection.findMany({
                        where: { loanAccountId: accountId },
                        orderBy: [{ collectionDate: 'asc' }, { id: 'asc' }]
                    });

                    let runningTotalPaid = 0;
                    const updatedTotalLoan = updatedAccount.loanAmount + updatedAccount.interestAmount;
                    for (const c of collections) {
                        runningTotalPaid += c.collectedAmount;
                        const balanceAmount = updatedTotalLoan - runningTotalPaid;
                        await tx.collection.update({
                            where: { id: c.id },
                            data: { balanceAmount }
                        });
                    }
                }

                return updatedAccount;
            },
            {
                isolationLevel: 'Serializable'
            }
        );
    }

    async importAccounts(clientId: number, lineNumber: number, accounts: any[], superAdminId: number) {
        const importKey = `${clientId}_${lineNumber}`;
        if (AccountsService.activeImports.has(importKey)) {
            throw new BadRequestException('An import process is already running for this line. Please wait.');
        }
        AccountsService.activeImports.add(importKey);

        try {
            const client = await this.prisma.client.findUnique({
                where: { id: clientId }
            });
            if (!client) {
                throw new NotFoundException('Client organization not found.');
            }

            const line = await this.prisma.line.findFirst({
                where: { clientId, lineNumber }
            });
            if (!line) {
                throw new NotFoundException(`Line ${lineNumber} not found for this client.`);
            }

            const prefix = client.uniqueCode.toUpperCase();

            // Find current sequence for customer code
            const lastCustomer = await this.prisma.customer.findFirst({
                where: {
                    clientId,
                    customerCode: { startsWith: prefix }
                },
                orderBy: {
                    customerCode: 'desc'
                }
            });

            let lastCustomerSeq = 0;
            if (lastCustomer) {
                const numericPart = lastCustomer.customerCode.slice(prefix.length);
                const parsed = Number.parseInt(numericPart, 10);
                if (!isNaN(parsed)) {
                    lastCustomerSeq = parsed;
                }
            }

            // Fetch all existing customers for this client to check by name in memory
            const existingCustomers = await this.prisma.customer.findMany({
                where: { clientId }
            });
            const customerMap = new Map<string, typeof existingCustomers[0]>();
            for (const cust of existingCustomers) {
                customerMap.set(cust.name.toLowerCase().trim(), cust);
            }

            // Fetch all active loan accounts on this line to check duplicate in memory
            const existingActiveAccounts = await this.prisma.loanAccount.findMany({
                where: { clientId, lineNumber, status: 'ACTIVE' }
            });
            const activeAccountNos = new Set(existingActiveAccounts.map(la => la.accountNo));

            // Determine starting collection order
            const maxAcc = await this.prisma.loanAccount.findFirst({
                where: { clientId, lineNumber, status: 'ACTIVE' },
                orderBy: { collectionOrder: 'desc' }
            });
            let currentMaxOrder = maxAcc ? maxAcc.collectionOrder : -1;

            const results: any[] = [];
            const seenAccountNosInFile = new Set<number>();

            // Phase 1: Pre-validation and customer creation preparation
            const newCustomersData: any[] = [];
            const customersToCreateSet = new Set<string>();

            const validatedRows: any[] = [];

            for (const acc of accounts) {
                const rowNum = acc.rowNum || '?';
                try {
                    const rawAccountNo = acc.accountNo;
                    const name = acc.name?.trim();
                    const openDateStr = acc.openDate?.trim();
                    const rawLoanAmount = acc.loanAmount;
                    const rawInterestAmount = acc.interestAmount;
                    const rawPaidAmount = acc.paidAmount ?? acc.balanceAmount; // Fallback to balanceAmount

                    // Check if row is completely empty
                    if (
                        !rawAccountNo &&
                        !name &&
                        !openDateStr &&
                        !rawLoanAmount &&
                        !rawInterestAmount &&
                        !rawPaidAmount
                    ) {
                        continue; // Skip silently
                    }

                    if (!name) {
                        throw new Error('Customer Name is required.');
                    }
                    if (!openDateStr) {
                        throw new Error('Open Date is required.');
                    }
                    if (
                        rawLoanAmount === undefined ||
                        rawLoanAmount === null ||
                        rawLoanAmount === '' ||
                        isNaN(Number.parseFloat(rawLoanAmount)) ||
                        Number.parseFloat(rawLoanAmount) < 0
                    ) {
                        throw new Error('Invalid or missing Loan Amount.');
                    }
                    if (
                        rawInterestAmount === undefined ||
                        rawInterestAmount === null ||
                        rawInterestAmount === '' ||
                        isNaN(Number.parseFloat(rawInterestAmount)) ||
                        Number.parseFloat(rawInterestAmount) < 0
                    ) {
                        throw new Error('Invalid or missing Interest Amount.');
                    }
                    if (
                        rawPaidAmount === undefined ||
                        rawPaidAmount === null ||
                        rawPaidAmount === '' ||
                        isNaN(Number.parseFloat(rawPaidAmount)) ||
                        Number.parseFloat(rawPaidAmount) < 0
                    ) {
                        throw new Error('Invalid or missing Paid Amount.');
                    }

                    const loanAmount = Number.parseFloat(rawLoanAmount);
                    const interestAmount = Number.parseFloat(rawInterestAmount);
                    const paidAmount = Number.parseFloat(rawPaidAmount);

                    const accountNo = Number.parseInt(rawAccountNo, 10);
                    if (isNaN(accountNo) || accountNo < 1 || accountNo > 999) {
                        throw new Error('Account Number must be a number between 1 and 999.');
                    }

                    if (seenAccountNosInFile.has(accountNo)) {
                        throw new Error(`Account Number ${accountNo} is duplicated within the uploaded file.`);
                    }
                    seenAccountNosInFile.add(accountNo);

                    // Parse open date
                    let parsedOpenDate: Date;
                    const parts = openDateStr.split('-');
                    if (parts.length === 3) {
                        const day = Number.parseInt(parts[0], 10);
                        const month = Number.parseInt(parts[1], 10) - 1;
                        const year = Number.parseInt(parts[2], 10);
                        parsedOpenDate = new Date(Date.UTC(year, month, day));
                    } else {
                        const temp = new Date(openDateStr);
                        if (isNaN(temp.getTime())) {
                            throw new Error('Invalid open date format (expected DD-MM-YYYY or YYYY-MM-DD).');
                        }
                        parsedOpenDate = new Date(Date.UTC(temp.getFullYear(), temp.getMonth(), temp.getDate()));
                    }

                    if (isNaN(parsedOpenDate.getTime())) {
                        throw new Error('Invalid open date.');
                    }

                    const todayISTMidnight = toISTMidnightUTC(new Date());
                    if (parsedOpenDate > todayISTMidnight) {
                        throw new Error('Open Date cannot be in the future.');
                    }

                    // Check duplicate account number in memory
                    if (activeAccountNos.has(accountNo)) {
                        throw new Error(`Account Number ${accountNo} is already active on this line.`);
                    }

                    const normalizedName = name.toLowerCase().trim();
                    let customer = customerMap.get(normalizedName);

                    if (!customer && !customersToCreateSet.has(normalizedName)) {
                        // Generate code for new customer
                        lastCustomerSeq += 1;
                        const customerCode = `${prefix}${String(lastCustomerSeq).padStart(4, '0')}`;

                        newCustomersData.push({
                            customerCode,
                            clientId,
                            name,
                            status: 'ACTIVE',
                            creditLimit: (loanAmount + interestAmount) * 2,
                            createdBy: superAdminId,
                            updatedBy: superAdminId
                        });
                        customersToCreateSet.add(normalizedName);
                    }

                    validatedRows.push({
                        rowNum,
                        accountNo,
                        name,
                        parsedOpenDate,
                        loanAmount,
                        interestAmount,
                        paidAmount,
                        normalizedName
                    });

                } catch (err: any) {
                    results.push({
                        rowNum,
                        accountNo: acc.accountNo || 'N/A',
                        customerName: acc.name || 'N/A',
                        status: 'ERROR',
                        message: err.message || 'Unknown error'
                    });
                }
            }

            // Phase 2: Create new customers in bulk
            if (newCustomersData.length > 0) {
                await this.prisma.customer.createMany({
                    data: newCustomersData
                });

                // Add the newly created customers to existing customerMap so they can be retrieved
                for (const newCust of newCustomersData) {
                    customerMap.set(newCust.name.toLowerCase().trim(), newCust);
                }
            }

            // Phase 3: Prepare loan accounts and collections data
            const newLoanAccountsData: any[] = [];
            const accountsWithPayments: any[] = [];

            for (const row of validatedRows) {
                const customer = customerMap.get(row.normalizedName);
                if (!customer) continue; // Should not happen since we created missing ones

                const totalLoanAmount = row.loanAmount + row.interestAmount;
                const balanceAmount = Math.max(0, totalLoanAmount - row.paidAmount);

                currentMaxOrder += 1;

                newLoanAccountsData.push({
                    clientId,
                    customerCode: customer.customerCode,
                    accountType: 'NEW',
                    lineNumber,
                    openDate: row.parsedOpenDate,
                    accountNo: row.accountNo,
                    loanAmount: row.loanAmount,
                    interestAmount: row.interestAmount,
                    processingAmount: 0,
                    noOfDue: line.lineType === 'Weekly' ? 10 : 100,
                    dueAmount: (row.loanAmount + row.interestAmount) / (line.lineType === 'Weekly' ? 10 : 100),
                    overDueDays: 100,
                    collectionOrder: currentMaxOrder,
                    status: 'ACTIVE',
                    paidAmount: row.paidAmount,
                    balanceAmount,
                    loanType: line.lineType,
                    weeklyDay: line.weeklyDay || null,
                    createdBy: superAdminId,
                    updatedBy: superAdminId
                });

                if (row.paidAmount > 0) {
                    accountsWithPayments.push({
                        accountNo: row.accountNo,
                        paidAmount: row.paidAmount,
                        balanceAmount,
                        openDate: row.parsedOpenDate
                    });
                }
            }

            // Phase 4: Create loan accounts in bulk
            if (newLoanAccountsData.length > 0) {
                await this.prisma.loanAccount.createMany({
                    data: newLoanAccountsData
                });

                // Phase 5: Map newly created loan account IDs for collections
                if (accountsWithPayments.length > 0) {
                    const createdAccounts = await this.prisma.loanAccount.findMany({
                        where: {
                            clientId,
                            lineNumber,
                            accountNo: { in: accountsWithPayments.map(ap => ap.accountNo) },
                            status: 'ACTIVE'
                        },
                        select: {
                            id: true,
                            accountNo: true
                        }
                    });

                    const accountIdMap = new Map<number, number>();
                    for (const la of createdAccounts) {
                        accountIdMap.set(la.accountNo, la.id);
                    }

                    const newCollectionsData: any[] = [];
                    for (const pay of accountsWithPayments) {
                        const loanAccountId = accountIdMap.get(pay.accountNo);
                        if (loanAccountId) {
                            newCollectionsData.push({
                                clientId,
                                loanAccountId,
                                collectionDate: pay.openDate,
                                collectionAmount: pay.paidAmount,
                                collectedAmount: pay.paidAmount,
                                balanceAmount: pay.balanceAmount,
                                paymentMode: 'CASH',
                                createdBy: superAdminId,
                                updatedBy: superAdminId
                            });
                        }
                    }

                    if (newCollectionsData.length > 0) {
                        await this.prisma.collection.createMany({
                            data: newCollectionsData
                        });
                    }
                }

                // Add success results
                for (const row of validatedRows) {
                    const customer = customerMap.get(row.normalizedName);
                    results.push({
                        rowNum: row.rowNum,
                        accountNo: row.accountNo,
                        customerName: row.name,
                        customerCode: customer ? customer.customerCode : 'N/A',
                        status: 'SUCCESS',
                        message: 'Imported successfully'
                    });
                }
            }

            const importedCount = results.filter(r => r.status === 'SUCCESS').length;
            const failedCount = results.filter(r => r.status === 'ERROR').length;

            return {
                message: `Import process finished: ${importedCount} succeeded, ${failedCount} failed.`,
                importedCount,
                failedCount,
                results
            };
        } finally {
            AccountsService.activeImports.delete(importKey);
        }
    }
}
