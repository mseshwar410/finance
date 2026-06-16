"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('Starting daily update of active loan days...');
    const activeAccounts = await prisma.loanAccount.findMany({
        where: { status: 'ACTIVE' }
    });
    const today = new Date();
    const d2 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    let updatedCount = 0;
    for (const acc of activeAccounts) {
        const openDate = new Date(acc.openDate);
        const d1 = new Date(openDate.getFullYear(), openDate.getMonth(), openDate.getDate());
        const diffTime = d2.getTime() - d1.getTime();
        const noOfDays = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
        if (acc.noOfDays !== noOfDays) {
            await prisma.loanAccount.update({
                where: { id: acc.id },
                data: { noOfDays }
            });
            updatedCount++;
        }
    }
    console.log(`✅ Finished. Updated ${updatedCount} active accounts.`);
}
main()
    .catch(console.error)
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=update-active-days.js.map