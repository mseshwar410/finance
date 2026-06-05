import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateAddressDto } from './dto/create-address.dto';

@Injectable()
export class AddNewAddressService {
    constructor(private readonly prisma: PrismaService) {}

    async getClientIdBySuperAdmin(superAdminId: number): Promise<number | null> {
        const client = await this.prisma.client.findFirst({
            where: { superAdminId }
        });
        return client ? client.id : null;
    }

    async create(createAddressDto: CreateAddressDto) {
        const { clientId, ...addressData } = createAddressDto;

        return this.prisma.$transaction(async tx => {
            let customId: string;
            if (clientId) {
                const client = await tx.client.findUnique({
                    where: { id: clientId }
                });
                if (!client) {
                    throw new NotFoundException('Client not found');
                }

                const prefix = client.uniqueCode.toUpperCase();

                // Find the highest existing ID with this prefix in address table
                const lastAddress = await tx.address.findFirst({
                    where: {
                        clientId,
                        id: { startsWith: prefix }
                    },
                    orderBy: {
                        id: 'desc'
                    }
                });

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

                let lastAddressSeq = 0;
                if (lastAddress) {
                    const numericPart = lastAddress.id.slice(prefix.length);
                    const parsed = Number.parseInt(numericPart, 10);
                    if (!isNaN(parsed)) {
                        lastAddressSeq = parsed;
                    }
                }

                let lastCustomerSeq = 0;
                if (lastCustomer) {
                    const numericPart = lastCustomer.customerCode.slice(prefix.length);
                    const parsed = Number.parseInt(numericPart, 10);
                    if (!isNaN(parsed)) {
                        lastCustomerSeq = parsed;
                    }
                }

                const nextSeq = Math.max(lastAddressSeq, lastCustomerSeq) + 1;
                customId = `${prefix}${String(nextSeq).padStart(4, '0')}`;
            } else {
                const count = await tx.address.count();
                customId = `ADDR${String(count + 1).padStart(4, '0')}`;
            }

            // Create matching Customer record if clientId is present
            if (clientId) {
                const customerName = [addressData.middleName, addressData.surname].filter(Boolean).join(' ');
                await tx.customer.create({
                    data: {
                        customerCode: customId,
                        clientId,
                        name: customerName || 'Unnamed Customer',
                        email: null,
                        phone: addressData.mobileNumber,
                        aadhaar: addressData.aadhaar ?? null,
                        pan: null,
                        creditLimit: addressData.creditLimit ?? null,
                        area: addressData.area ?? null,
                        address: addressData.address ?? null,
                        pincode: addressData.pincode ?? null,
                        status: 'ACTIVE'
                    }
                });
            }

            // Create the address record
            const address = await tx.address.create({
                data: {
                    id: customId,
                    title: addressData.title ?? null,
                    middleName: addressData.middleName,
                    surname: addressData.surname ?? null,
                    fatherTitle: addressData.fatherTitle ?? null,
                    dob: addressData.dob ?? null,
                    aadhaar: addressData.aadhaar ?? null,
                    address: addressData.address ?? null,
                    area: addressData.area ?? null,
                    district: addressData.district ?? null,
                    state: addressData.state ?? null,
                    city: addressData.city ?? null,
                    taluk: addressData.taluk ?? null,
                    pincode: addressData.pincode ?? null,
                    mobileNumber: addressData.mobileNumber,
                    phoneNumber: addressData.phoneNumber ?? null,
                    faxNumber: addressData.faxNumber ?? null,
                    idProof1: addressData.idProof1 ?? null,
                    idProof2: addressData.idProof2 ?? null,
                    addressProof1: addressData.addressProof1 ?? null,
                    addressProof2: addressData.addressProof2 ?? null,
                    shopType: addressData.shopType ?? null,
                    shopName: addressData.shopName ?? null,
                    custId: customId,
                    creditLimit: addressData.creditLimit ?? null,
                    intByCustomer: addressData.intByCustomer ?? null,
                    intByEmployee: addressData.intByEmployee ?? null,
                    clientId: clientId ?? null
                }
            });

            return address;
        });
    }

    async findAll(clientId?: number) {
        const where = clientId ? { clientId } : {};
        return this.prisma.address.findMany({
            where,
            orderBy: {
                createdAt: 'desc'
            }
        });
    }

    async findOne(id: string) {
        const address = await this.prisma.address.findUnique({
            where: { id }
        });

        if (!address) {
            throw new NotFoundException('Address record not found');
        }

        return address;
    }

    async update(id: string, updateAddressDto: CreateAddressDto) {
        const address = await this.prisma.address.findUnique({
            where: { id }
        });

        if (!address) {
            throw new NotFoundException('Address record not found');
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

        return this.prisma.$transaction(async tx => {
            // 1. Update Address
            const updatedAddress = await tx.address.update({
                where: { id },
                data: {
                    title: addressData.title ?? null,
                    middleName: addressData.middleName,
                    surname: addressData.surname ?? null,
                    fatherTitle: addressData.fatherTitle ?? null,
                    dob: addressData.dob ?? null,
                    aadhaar: addressData.aadhaar ?? null,
                    address: addressData.address,
                    area: addressData.area,
                    district: addressData.district ?? null,
                    state: addressData.state ?? null,
                    city: addressData.city ?? null,
                    taluk: addressData.taluk ?? null,
                    pincode: addressData.pincode,
                    mobileNumber: addressData.mobileNumber,
                    phoneNumber: addressData.phoneNumber ?? null,
                    faxNumber: addressData.faxNumber ?? null,
                    idProof1: addressData.idProof1 ?? null,
                    idProof2: addressData.idProof2 ?? null,
                    addressProof1: addressData.addressProof1 ?? null,
                    addressProof2: addressData.addressProof2 ?? null,
                    shopType: addressData.shopType ?? null,
                    shopName: addressData.shopName ?? null,
                    custId: addressData.custId ?? id,
                    creditLimit: addressData.creditLimit,
                    intByCustomer: addressData.intByCustomer ?? null,
                    intByEmployee: addressData.intByEmployee ?? null,
                    clientId: clientId ?? null
                }
            });

            // 2. Sync/Update Customer record if it exists, or create it if not
            const customerName = [addressData.middleName, addressData.surname].filter(Boolean).join(' ');
            const existingCustomer = await tx.customer.findUnique({
                where: { customerCode: id }
            });

            if (existingCustomer) {
                await tx.customer.update({
                    where: { id: existingCustomer.id },
                    data: {
                        name: customerName || 'Unnamed Customer',
                        phone: addressData.mobileNumber,
                        aadhaar: addressData.aadhaar ?? null,
                        creditLimit: addressData.creditLimit ?? null,
                        area: addressData.area ?? null,
                        address: addressData.address ?? null,
                        pincode: addressData.pincode ?? null,
                        status: address.status === 'Inactive' ? 'INACTIVE' : 'ACTIVE'
                    }
                });
            } else if (clientId) {
                await tx.customer.create({
                    data: {
                        customerCode: id,
                        clientId,
                        name: customerName || 'Unnamed Customer',
                        email: null,
                        phone: addressData.mobileNumber,
                        aadhaar: addressData.aadhaar ?? null,
                        pan: null,
                        creditLimit: addressData.creditLimit ?? null,
                        area: addressData.area ?? null,
                        address: addressData.address ?? null,
                        pincode: addressData.pincode ?? null,
                        status: 'ACTIVE'
                    }
                });
            }

            return updatedAddress;
        });
    }
}
