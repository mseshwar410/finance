"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('Fetching all loan accounts...');
    const accounts = await prisma.loanAccount.findMany({
        include: {
            collections: true
        }
    });
    console.log(`Found ${accounts.length} accounts. Updating paidAmount and balanceAmount...`);
    for (const acc of accounts) {
        const totalLoan = acc.loanAmount + acc.interestAmount;
        const paidAmount = acc.collections.reduce((sum, col) => sum + col.collectedAmount, 0);
        const balanceAmount = totalLoan - paidAmount;
        await prisma.loanAccount.update({
            where: { id: acc.id },
            data: {
                paidAmount,
                balanceAmount
            }
        });
    }
    console.log('✅ Update completed!');
}
main()
    .catch(e => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=update-existing-balances.js.map