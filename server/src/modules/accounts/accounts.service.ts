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

    async checkAvailability(accountNo: string, clientId: number, lineNumber?: number) {
        const numVal = Number.parseInt(accountNo, 10);
        const searchAccNo = !isNaN(numVal) ? String(numVal) : accountNo;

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
        const searchAccNo = !isNaN(numVal) ? String(numVal) : accountNo;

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
                collections: true
            }
        });

        if (!account) {
            throw new NotFoundException('Account Number not found.');
        }

        const collections = account.collections || [];
        const paidAmount = collections.reduce((sum, col) => sum + col.collectedAmount, 0);
        const paidDues = collections.filter(col => col.collectedAmount > 0).length;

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

        };
    }

    async closeAccount(
        clientId: number,
        accountId: number,
        superAdminId?: number,
        discount?: number,
        penalty?: number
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

        const closedDate = toISTMidnightUTC(new Date());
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

    async searchDetails(clientId: number, type: string, query: string, lineNumber?: number) {
        const whereClause: any = { clientId };

        if (lineNumber !== undefined && !isNaN(lineNumber)) {
            whereClause.lineNumber = lineNumber;
        }

        if (type === 'accountNo') {
            const numVal = Number.parseInt(query, 10);
            const normalizedQuery = !isNaN(numVal) ? String(numVal) : query;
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
        const accountNo = String(numVal);

        // 4. Parse open date
        let parsedOpenDate: Date;
        const parts = data.openDate.split('-');
        if (parts.length === 3) {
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

        // 5. Use transaction to process renewal and creation
        return this.prisma.$transaction(
            async tx => {
                // Check for duplicate active loan accounts
                const existingActive = await tx.loanAccount.findFirst({
                    where: {
                        clientId,
                        lineNumber: data.lineNumber,
                        accountNo,
                        status: 'ACTIVE'
                    }
                });

                if (existingActive) {
                    // If it is a RENEWAL, we can mark the old one as RENEWED, so we don't throw duplicate error
                    if (data.accountType === 'RENEWAL') {
                        await tx.loanAccount.update({
                            where: { id: existingActive.id },
                            data: {
                                status: 'RENEWED',
                                updatedBy: superAdminId ?? null
                            }
                        });
                    } else {
                        throw new BadRequestException('Account Number already existsjj.');
                    }
                }

                // Determine collection order
                let targetOrder = 0;
                if (data.accountType === 'RENEWAL' && existingActive) {
                    targetOrder = existingActive.collectionOrder;
                } else if (data.collectionOrderNo) {
                    // Find the preceding account by accountNo
                    const precedingAcc = await tx.loanAccount.findFirst({
                        where: {
                            clientId,
                            lineNumber: data.lineNumber,
                            accountNo: data.collectionOrderNo,
                            status: 'ACTIVE'
                        }
                    });

                    if (precedingAcc) {
                        targetOrder = precedingAcc.collectionOrder + 1;
                        // Increment collectionOrder for all subsequent accounts in this line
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
                    } else {
                        // Preceding account not found, put it at the end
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
                        weeklyDay: data.weeklyDay || null,
                        createdBy: superAdminId ?? null,
                        updatedBy: superAdminId ?? null
                    }
                });

                // Write renewal history if renewal
                if (data.accountType === 'RENEWAL' && existingActive) {
                    await tx.loanRenewalHistory.create({
                        data: {
                            previousAccountId: existingActive.id,
                            newAccountId: newAccount.id,
                            remarks: `Renewed from Account No: ${existingActive.accountNo}`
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
        if (status) {
            whereClause.status = status;
        }
        if (lineNumber !== undefined && !isNaN(lineNumber)) {
            whereClause.lineNumber = lineNumber;
        }

        const validFrom = fromDate && fromDate.trim() !== '' ? new Date(fromDate) : null;
        const validTo = toDate && toDate.trim() !== '' ? new Date(toDate) : null;

        if ((validFrom && !isNaN(validFrom.getTime())) || (validTo && !isNaN(validTo.getTime()))) {
            const dateField = status === 'CLOSED' ? 'closedDate' : 'openDate';
            whereClause[dateField] = {};
            if (validFrom && !isNaN(validFrom.getTime())) {
                validFrom.setHours(0, 0, 0, 0);
                whereClause[dateField].gte = validFrom;
            }
            if (validTo && !isNaN(validTo.getTime())) {
                validTo.setHours(23, 59, 59, 999);
                whereClause[dateField].lte = validTo;
            }
        }

        return this.prisma.loanAccount.findMany({
            where: whereClause,
            include: {
                customer: true
            },
            orderBy: [{ collectionOrder: 'asc' }, { accountNo: 'asc' }]
        });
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
            const numVal = Number.parseInt(acc.accountNo, 10);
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

    async update(
        clientId: number,
        accountId: number,
        data: UpdateAccountDto,
        superAdminId?: number
    ) {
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
            const normalizedAccNo = String(numVal);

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

        // Recalculate balanceAmount if loanAmount or interestAmount changed
        if (updateData.loanAmount !== undefined || updateData.interestAmount !== undefined) {
            const loanAmount = updateData.loanAmount !== undefined ? updateData.loanAmount : existingAccount.loanAmount;
            const interestAmount = updateData.interestAmount !== undefined ? updateData.interestAmount : existingAccount.interestAmount;
            const totalLoan = loanAmount + interestAmount;
            updateData.balanceAmount = totalLoan - existingAccount.paidAmount;
        }

        return this.prisma.$transaction(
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
}
