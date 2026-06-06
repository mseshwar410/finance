import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateAccountDto } from './dto/create-account.dto';

@Injectable()
export class AccountsService {
    constructor(private readonly prisma: PrismaService) {}

    async getClientIdBySuperAdmin(superAdminId: number): Promise<number | null> {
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
            phone: customer.phone,
            address: customer.address,
            creditLimit: customer.creditLimit || 0
        };
    }

    async searchActiveAccount(accountNo: string, clientId: number) {
        const account = await this.prisma.loanAccount.findFirst({
            where: {
                accountNo,
                clientId,
                status: 'ACTIVE'
            },
            include: {
                customer: true
            }
        });

        if (!account) {
            throw new NotFoundException('Account Number not found.');
        }

        return {
            id: account.id,
            customerCode: account.customerCode,
            customerName: account.customer.name,
            address: account.customer.address,
            phone: account.customer.phone,
            creditLimit: account.customer.creditLimit || 0,
            lineNumber: account.lineNumber,
            loanAmount: account.loanAmount,
            interestAmount: account.interestAmount,
            processingAmount: account.processingAmount,
            noOfDue: account.noOfDue,
            dueAmount: account.dueAmount,
            collectionOrderNo: account.collectionOrderNo,
            previousCustomerAcNo: account.previousCustomerAcNo
        };
    }

    async create(clientId: number, data: CreateAccountDto) {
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
        let accountNo = '';
        if (data.accountType === 'NEW') {
            // Prepend line number to the 3-digit padded entered account number
            const paddedNo = data.enteredAccountNo.padStart(3, '0');
            accountNo = `${data.lineNumber}${paddedNo}`;
        } else {
            // For renewal, use the entered account number directly
            accountNo = data.enteredAccountNo;
        }

        // 4. Parse open date
        let parsedOpenDate: Date;
        const parts = data.openDate.split('-');
        if (parts.length === 3) {
            const day = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1;
            const year = parseInt(parts[2], 10);
            parsedOpenDate = new Date(year, month, day);
        } else {
            parsedOpenDate = new Date(data.openDate);
        }

        if (isNaN(parsedOpenDate.getTime())) {
            throw new BadRequestException('Invalid open date format.');
        }

        // 5. Use transaction to process renewal and creation
        return this.prisma.$transaction(async (tx) => {
            // Check for duplicate active loan accounts
            const existingActive = await tx.loanAccount.findFirst({
                where: {
                    clientId,
                    accountNo,
                    status: 'ACTIVE'
                }
            });

            if (existingActive) {
                // If it is a RENEWAL, we can mark the old one as RENEWED, so we don't throw duplicate error
                if (data.accountType === 'RENEWAL') {
                    await tx.loanAccount.update({
                        where: { id: existingActive.id },
                        data: { status: 'RENEWED' }
                    });
                } else {
                    throw new BadRequestException('Account Number already exists.');
                }
            }

            // Create new loan account
            return tx.loanAccount.create({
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
                    previousCustomerAcNo: data.previousCustomerAcNo || null,
                    collectionOrderNo: data.collectionOrderNo || null,
                    status: 'ACTIVE'
                }
            });
        });
    }

    async findAll(clientId: number, status?: string) {
        const whereClause: any = { clientId };
        if (status) {
            whereClause.status = status;
        }

        return this.prisma.loanAccount.findMany({
            where: whereClause,
            include: {
                customer: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
    }
}
