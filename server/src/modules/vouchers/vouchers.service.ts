import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateVoucherDto, UpdateVoucherDto } from './dto/create-voucher.dto';

@Injectable()
export class VouchersService {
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

        const maxAllowed = new Date();
        // Add 1 day buffer to handle timezone offsets (e.g. client is in +5:30 while server is in UTC)
        maxAllowed.setDate(maxAllowed.getDate() + 1);
        maxAllowed.setHours(23, 59, 59, 999);
        if (parsedDate > maxAllowed) {
            throw new BadRequestException('Voucher date cannot be in the future');
        }

        return parsedDate;
    }

    private validateTypeAndCategory(voucherType: 'RECEIPT' | 'PAYMENT', category: string) {
        const validPaymentCategories = [
            'LINE_VOUCHER',
            'EMPLOYEE_VOUCHER',
            'EXPENSE_VOUCHER',
            'LINE_MINUS_VOUCHER',
            'LINE_RETURN_VOUCHER'
        ];
        const validReceiptCategories = [
            'LINE_INVESTMENT_VOUCHER',
            'LINE_VOUCHER',
            'EMPLOYEE_VOUCHER',
            'LINE_PLUS_VOUCHER'
        ];

        if (voucherType === 'PAYMENT' && !validPaymentCategories.includes(category)) {
            throw new BadRequestException(`Category ${category} is not allowed for PAYMENT vouchers`);
        }
        if (voucherType === 'RECEIPT' && !validReceiptCategories.includes(category)) {
            throw new BadRequestException(`Category ${category} is not allowed for RECEIPT vouchers`);
        }
    }

    async create(clientId: number, data: CreateVoucherDto, userId: number) {
        this.validateTypeAndCategory(data.voucherType, data.category);

        const parsedDate = this.normalizeDate(data.voucherDate);

        // Validations of linked records if present
        if (data.lineNumber !== undefined && data.lineNumber !== null) {
            const line = await this.prisma.line.findFirst({
                where: { clientId, lineNumber: data.lineNumber }
            });
            if (!line) {
                throw new BadRequestException(`Line number ${data.lineNumber} does not exist`);
            }
        }

        if (data.customerCode) {
            const customer = await this.prisma.customer.findFirst({
                where: { clientId, customerCode: data.customerCode }
            });
            if (!customer) {
                throw new BadRequestException(`Customer with code ${data.customerCode} not found`);
            }
        }

        if (data.employeeId) {
            const employee = await this.prisma.superAdmin.findFirst({
                where: { clientId, id: data.employeeId }
            });
            if (!employee) {
                throw new BadRequestException(`Employee not found`);
            }
        }

        if (data.expenseId) {
            const expense = await this.prisma.expenseMaster.findFirst({
                where: { clientId, id: data.expenseId }
            });
            if (!expense) {
                throw new BadRequestException(`Expense record not found`);
            }
        }

        return this.prisma.voucher.create({
            data: {
                clientId,
                voucherType: data.voucherType,
                category: data.category,
                voucherDate: parsedDate,
                amount: data.amount,
                remarks: data.remarks || null,
                lineNumber: data.lineNumber || null,
                expenseId: data.expenseId || null,
                employeeId: data.employeeId || null,
                customerCode: data.customerCode || null,
                createdBy: userId,
                updatedBy: userId
            }
        });
    }

    async findAll(clientId: number, query: any) {
        const where: any = { clientId };

        if (query.dateFrom || query.dateTo) {
            where.voucherDate = {};
            if (query.dateFrom) {
                where.voucherDate.gte = this.normalizeDate(query.dateFrom);
            }
            if (query.dateTo) {
                where.voucherDate.lte = this.normalizeDate(query.dateTo);
            }
        }

        if (query.lineNumber !== undefined && query.lineNumber !== null && query.lineNumber !== '') {
            where.lineNumber = Number(query.lineNumber);
        }

        if (query.voucherType) {
            where.voucherType = query.voucherType;
        }

        if (query.category) {
            where.category = query.category;
        }

        return this.prisma.voucher.findMany({
            where,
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
    }

    async findOne(id: number, clientId: number) {
        const voucher = await this.prisma.voucher.findFirst({
            where: { id, clientId },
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
            }
        });

        if (!voucher) {
            throw new NotFoundException('Voucher not found');
        }

        return voucher;
    }

    async update(id: number, clientId: number, data: UpdateVoucherDto, userId: number) {
        const existing = await this.findOne(id, clientId);

        const updatedType = data.voucherType ?? existing.voucherType;
        const updatedCategory = data.category ?? existing.category;
        this.validateTypeAndCategory(updatedType, updatedCategory);

        const updatePayload: any = {
            voucherType: updatedType,
            category: updatedCategory,
            updatedBy: userId
        };

        if (data.voucherDate !== undefined) {
            updatePayload.voucherDate = this.normalizeDate(data.voucherDate);
        }
        if (data.amount !== undefined) {
            updatePayload.amount = data.amount;
        }
        if (data.remarks !== undefined) {
            updatePayload.remarks = data.remarks;
        }
        if (data.lineNumber !== undefined) {
            updatePayload.lineNumber = data.lineNumber;
        }
        if (data.expenseId !== undefined) {
            updatePayload.expenseId = data.expenseId;
        }
        if (data.employeeId !== undefined) {
            updatePayload.employeeId = data.employeeId;
        }
        if (data.customerCode !== undefined) {
            updatePayload.customerCode = data.customerCode;
        }

        return this.prisma.voucher.update({
            where: { id },
            data: updatePayload
        });
    }

    async delete(id: number, clientId: number) {
        await this.findOne(id, clientId);
        return this.prisma.voucher.delete({
            where: { id }
        });
    }
}
