"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    const user = await prisma.superAdmin.findFirst({
        where: {
            phone: '9750781040'
        },
        include: {
            role: true,
            clients: true
        }
    });
    console.log('User Details:');
    console.log(JSON.stringify(user, null, 2));
}
main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
//# sourceMappingURL=check_user.js.map