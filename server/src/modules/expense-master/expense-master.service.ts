import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateExpenseMasterDto, UpdateExpenseMasterDto } from './dto/create-expense-master.dto';

@Injectable()
export class ExpenseMasterService {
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

    async create(clientId: number, data: CreateExpenseMasterDto) {
        // Verify line number exists for this client
        const lineExists = await this.prisma.line.findFirst({
            where: { clientId, lineNumber: data.lineNumber }
        });

        if (!lineExists) {
            throw new BadRequestException(`Line number ${data.lineNumber} does not exist for this client`);
        }

        // Check if an expense with the same name already exists for this line number
        const existingExpense = await this.prisma.expenseMaster.findFirst({
            where: {
                clientId,
                lineNumber: data.lineNumber,
                expenseName: data.expenseName
            }
        });

        if (existingExpense) {
            throw new BadRequestException(
                `Expense name "${data.expenseName}" already exists for Line ${data.lineNumber}`
            );
        }

        return this.prisma.expenseMaster.create({
            data: {
                clientId,
                lineNumber: data.lineNumber,
                expenseName: data.expenseName,
                status: data.status ?? 'ACTIVE'
            }
        });
    }

    async findAll(clientId: number) {
        return this.prisma.expenseMaster.findMany({
            where: { clientId },
            orderBy: { createdAt: 'desc' }
        });
    }

    async findOne(id: number, clientId: number) {
        const expense = await this.prisma.expenseMaster.findFirst({
            where: { id, clientId }
        });

        if (!expense) {
            throw new NotFoundException('Expense Master record not found');
        }

        return expense;
    }

    async update(id: number, clientId: number, data: UpdateExpenseMasterDto) {
        const expense = await this.findOne(id, clientId);

        if (data.expenseName !== undefined && data.expenseName !== expense.expenseName) {
            throw new BadRequestException('Expense name cannot be modified once created');
        }

        if (data.lineNumber !== undefined) {
            // Verify line number exists for this client
            const lineExists = await this.prisma.line.findFirst({
                where: { clientId, lineNumber: data.lineNumber }
            });

            if (!lineExists) {
                throw new BadRequestException(`Line number ${data.lineNumber} does not exist for this client`);
            }
        }

        const targetLineNumber = data.lineNumber !== undefined ? data.lineNumber : expense.lineNumber;
        const targetExpenseName = data.expenseName !== undefined ? data.expenseName : expense.expenseName;

        if (data.lineNumber !== undefined || data.expenseName !== undefined) {
            const duplicateExpense = await this.prisma.expenseMaster.findFirst({
                where: {
                    clientId,
                    lineNumber: targetLineNumber,
                    expenseName: targetExpenseName,
                    id: {
                        not: id
                    }
                }
            });

            if (duplicateExpense) {
                throw new BadRequestException(
                    `Expense name "${targetExpenseName}" already exists for Line ${targetLineNumber}`
                );
            }
        }

        return this.prisma.expenseMaster.update({
            where: { id: expense.id },
            data: {
                lineNumber: data.lineNumber !== undefined ? data.lineNumber : expense.lineNumber,
                expenseName: data.expenseName !== undefined ? data.expenseName : expense.expenseName,
                status: data.status !== undefined ? data.status : expense.status
            }
        });
    }
}
