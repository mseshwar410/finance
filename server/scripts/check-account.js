"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    const account = await prisma.loanAccount.findFirst({
        where: { accountNo: '2001' }
    });
    if (!account)
        return;
    let noOfDays = account.noOfDays;
    if (account.status === 'ACTIVE') {
        const openDate = new Date(account.openDate);
        const today = new Date();
        const d1 = new Date(openDate.getFullYear(), openDate.getMonth(), openDate.getDate());
        const d2 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const diffTime = d2.getTime() - d1.getTime();
        noOfDays = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
    }
    console.log('Calculated noOfDays:', noOfDays);
}
main().finally(() => prisma.$disconnect());
//# sourceMappingURL=check-account.js.map