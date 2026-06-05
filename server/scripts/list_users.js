"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    const users = await prisma.superAdmin.findMany({
        include: {
            role: true,
            clients: true
        }
    });
    const clients = await prisma.client.findMany({
        include: {
            superAdmin: true
        }
    });
    console.log('--- ALL USERS ---');
    console.log(JSON.stringify(users, null, 2));
    console.log('--- ALL CLIENTS ---');
    console.log(JSON.stringify(clients, null, 2));
}
main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
//# sourceMappingURL=list_users.js.map