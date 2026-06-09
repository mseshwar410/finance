"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jwt_1 = require("@nestjs/jwt");
const prisma_service_1 = require("../src/modules/database/prisma.service");
const auth_service_1 = require("../src/modules/auth/auth.service");
const addNewAddress_service_1 = require("../src/modules/addNewAddress/addNewAddress.service");
async function test() {
    const prisma = new prisma_service_1.PrismaService();
    const authService = new auth_service_1.AuthService(new jwt_1.JwtService(), prisma);
    const addressService = new addNewAddress_service_1.AddNewAddressService(prisma);
    console.log('Cleaning up existing test records...');
    const existingAdmin = await prisma.superAdmin.findFirst({
        where: {
            OR: [
                { email: 'rve@example.com' },
                { phone: '9876543210' }
            ]
        }
    });
    if (existingAdmin) {
        await prisma.customer.deleteMany({
            where: {
                client: {
                    superAdminId: existingAdmin.id
                }
            }
        });
        await prisma.client.deleteMany({
            where: {
                superAdminId: existingAdmin.id
            }
        });
        await prisma.superAdmin.delete({
            where: {
                id: existingAdmin.id
            }
        });
    }
    await prisma.customer.deleteMany({
        where: {
            client: {
                uniqueCode: 'RVE'
            }
        }
    });
    await prisma.client.deleteMany({
        where: {
            uniqueCode: 'RVE'
        }
    });
    console.log('Registering test SuperAdmin and Client RVE...');
    const userDetails = await authService.register('RVE Branch Head', 'rve@example.com', '9876543210', 'password123', 'RVE');
    console.log('Registered Client with ID:', userDetails.clientId, 'and unique code:', userDetails.uniqueCode);
    console.log('Creating Address 1...');
    const addr1 = await addressService.create({
        title: 'Mr',
        middleName: 'Samolw',
        surname: 'One',
        fatherTitle: 'Mr',
        dob: '1990-01-01',
        aadhaar: '123456789012',
        address: 'DF Sefs Road',
        area: 'Rajbhavan (Bangalore)',
        district: 'Bangalore',
        state: 'Karnataka',
        city: 'Bangalore North',
        taluk: 'Bangalore North',
        pincode: '560001',
        mobileNumber: '9988787666',
        phoneNumber: null,
        faxNumber: null,
        idProof1: null,
        idProof2: null,
        addressProof1: null,
        addressProof2: null,
        shopType: null,
        shopName: null,
        custId: null,
        creditLimit: 20000,
        intByCustomer: null,
        intByEmployee: null,
        clientId: userDetails.clientId,
    });
    console.log('Address 1 created with ID:', addr1.id);
    console.log('Creating Address 2...');
    const addr2 = await addressService.create({
        title: 'Mr',
        middleName: 'Samolw',
        surname: 'Two',
        fatherTitle: 'Mr',
        dob: '1990-01-01',
        aadhaar: '123456789013',
        address: 'DF Sefs Road',
        area: 'Rajbhavan (Bangalore)',
        district: 'Bangalore',
        state: 'Karnataka',
        city: 'Bangalore North',
        taluk: 'Bangalore North',
        pincode: '560001',
        mobileNumber: '9988787667',
        phoneNumber: null,
        faxNumber: null,
        idProof1: null,
        idProof2: null,
        addressProof1: null,
        addressProof2: null,
        shopType: null,
        shopName: null,
        custId: null,
        creditLimit: 20000,
        intByCustomer: null,
        intByEmployee: null,
        clientId: userDetails.clientId,
    });
    console.log('Address 2 created with ID:', addr2.id);
    console.log('Creating Address 3...');
    const addr3 = await addressService.create({
        title: 'Mr',
        middleName: 'Samolw',
        surname: 'Three',
        fatherTitle: 'Mr',
        dob: '1990-01-01',
        aadhaar: '123456789014',
        address: 'DF Sefs Road',
        area: 'Rajbhavan (Bangalore)',
        district: 'Bangalore',
        state: 'Karnataka',
        city: 'Bangalore North',
        taluk: 'Bangalore North',
        pincode: '560001',
        mobileNumber: '9988787668',
        phoneNumber: null,
        faxNumber: null,
        idProof1: null,
        idProof2: null,
        addressProof1: null,
        addressProof2: null,
        shopType: null,
        shopName: null,
        custId: null,
        creditLimit: 20000,
        intByCustomer: null,
        intByEmployee: null,
        clientId: userDetails.clientId,
    });
    console.log('Address 3 created with ID:', addr3.id);
    if (addr1.id === 'RVE0001' && addr2.id === 'RVE0002' && addr3.id === 'RVE0003') {
        console.log('🎉 SUCCESS: Custom Address IDs generated successfully!');
    }
    else {
        console.error('❌ FAILURE: Generated IDs did not match expected values.');
    }
    console.log('Cleaning up database...');
    await prisma.customer.deleteMany({
        where: {
            clientId: userDetails.clientId
        }
    });
    await prisma.client.deleteMany({
        where: {
            id: userDetails.clientId
        }
    });
    await prisma.superAdmin.deleteMany({
        where: {
            id: userDetails.id
        }
    });
    console.log('Cleanup finished.');
}
test()
    .then(() => process.exit(0))
    .catch((err) => {
    console.error(err);
    process.exit(1);
});
//# sourceMappingURL=verify_id_gen.js.map