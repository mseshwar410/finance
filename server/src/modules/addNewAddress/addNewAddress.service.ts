import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateAddressDto } from './dto/create-address.dto';

@Injectable()
export class AddNewAddressService {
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

    async create(createAddressDto: CreateAddressDto, superAdminId?: number) {
        const { clientId, ...addressData } = createAddressDto;

        if (!clientId) {
            throw new BadRequestException('Client ID is required');
        }

        return this.prisma.executeTransaction(async tx => {
            let customId: string;
            const client = await tx.client.findUnique({
                where: { id: clientId }
            });
            if (!client) {
                throw new NotFoundException('Client not found');
            }

            const prefix = client.uniqueCode.toUpperCase();

            // Find the highest existing customerCode with this prefix in customer table
            const lastCustomer = await tx.customer.findFirst({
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

            const nextSeq = lastCustomerSeq + 1;
            customId = `${prefix}${String(nextSeq).padStart(4, '0')}`;

            // Create matching Customer record
            const customer = await tx.customer.create({
                data: {
                    customerCode: customId,
                    clientId,
                    name: addressData.name || 'Unnamed Customer',
                    email: null,
                    phone: addressData.mobileNumber,
                    title: addressData.title ?? null,
                    surname: addressData.surname ?? null,
                    fatherTitle: addressData.fatherTitle ?? null,
                    fatherName: addressData.fatherName ?? null,
                    dob: addressData.dob ? new Date(addressData.dob) : null,
                    aadhaar: addressData.aadhaar ?? null,
                    address: addressData.address ?? null,
                    area: addressData.area ?? null,
                    pincode: addressData.pincode ?? null,
                    mobileNumber: addressData.mobileNumber,
                    idProof1: addressData.idProof1 ?? null,
                    idProof2: addressData.idProof2 ?? null,
                    addressProof1: addressData.addressProof1 ?? null,
                    addressProof2: addressData.addressProof2 ?? null,
                    shopType: addressData.shopType ?? null,
                    shopName: addressData.shopName ?? null,
                    creditLimit: addressData.creditLimit ?? null,
                    guarantorCode: addressData.guarantorCode ?? null,
                    status: 'ACTIVE',
                    createdBy: superAdminId ?? null,
                    updatedBy: superAdminId ?? null
                }
            });

            return {
                ...customer,
                id: customer.customerCode,
                status: 'Active'
            };
        });
    }

    async findAll(clientId?: number) {
        const where = clientId ? { clientId } : {};
        const customers = await this.prisma.customer.findMany({
            where,
            orderBy: {
                createdAt: 'desc'
            }
        });

        return customers.map(c => ({
            ...c,
            id: c.customerCode,
            status: c.status === 'ACTIVE' ? 'Active' : 'Inactive'
        }));
    }

    async findOne(id: string) {
        const customer = await this.prisma.customer.findUnique({
            where: { customerCode: id }
        });

        if (!customer) {
            throw new NotFoundException('Customer record not found');
        }

        return {
            ...customer,
            id: customer.customerCode,
            status: customer.status === 'ACTIVE' ? 'Active' : 'Inactive'
        };
    }

    async update(id: string, updateAddressDto: CreateAddressDto, superAdminId?: number) {
        const customer = await this.prisma.customer.findUnique({
            where: { customerCode: id }
        });

        if (!customer) {
            throw new NotFoundException('Customer record not found');
        }

        const { clientId, ...addressData } = updateAddressDto;

        if (clientId) {
            const client = await this.prisma.client.findUnique({
                where: { id: clientId }
            });
            if (!client) {
                throw new NotFoundException('Client not found');
            }
        }

        return this.prisma.executeTransaction(async tx => {
            const updatedCustomer = await tx.customer.update({
                where: { id: customer.id },
                data: {
                    name: addressData.name || 'Unnamed Customer',
                    phone: addressData.mobileNumber,
                    title: addressData.title ?? null,
                    surname: addressData.surname ?? null,
                    fatherTitle: addressData.fatherTitle ?? null,
                    fatherName: addressData.fatherName ?? null,
                    dob: addressData.dob ? new Date(addressData.dob) : null,
                    aadhaar: addressData.aadhaar ?? null,
                    address: addressData.address,
                    area: addressData.area,
                    pincode: addressData.pincode,
                    mobileNumber: addressData.mobileNumber,
                    idProof1: addressData.idProof1 ?? null,
                    idProof2: addressData.idProof2 ?? null,
                    addressProof1: addressData.addressProof1 ?? null,
                    addressProof2: addressData.addressProof2 ?? null,
                    shopType: addressData.shopType ?? null,
                    shopName: addressData.shopName ?? null,
                    creditLimit: addressData.creditLimit,
                    guarantorCode: addressData.guarantorCode ?? null,
                    status: updateAddressDto.status === 'Inactive' ? 'INACTIVE' : 'ACTIVE',
                    updatedBy: superAdminId ?? null
                }
            });

            return {
                ...updatedCustomer,
                id: updatedCustomer.customerCode,
                status: updatedCustomer.status === 'ACTIVE' ? 'Active' : 'Inactive'
            };
        });
    }

    async updateGps(id: string, address: string, superAdminId?: number) {
        const customer = await this.prisma.customer.findUnique({
            where: { customerCode: id }
        });

        if (!customer) {
            throw new NotFoundException('Customer record not found');
        }

        const updatedCustomer = await this.prisma.customer.update({
            where: { id: customer.id },
            data: {
                address,
                updatedBy: superAdminId ?? null
            }
        });

        return {
            id: updatedCustomer.customerCode,
            address: updatedCustomer.address,
            success: true
        };
    }

    async updateCreditLimit(id: string, creditLimit: number, superAdminId?: number) {
        const customer = await this.prisma.customer.findFirst({
            where: {
                OR: [
                    { customerCode: id },
                    ...(Number.isInteger(Number(id)) ? [{ id: Number(id) }] : [])
                ]
            }
        });

        if (!customer) {
            throw new NotFoundException('Customer record not found');
        }

        const updatedCustomer = await this.prisma.customer.update({
            where: { id: customer.id },
            data: {
                creditLimit,
                updatedBy: superAdminId ?? null
            }
        });

        return {
            id: updatedCustomer.customerCode,
            customerCode: updatedCustomer.customerCode,
            creditLimit: updatedCustomer.creditLimit,
            success: true
        };
    }
}
