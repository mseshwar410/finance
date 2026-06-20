import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log('Starting migration to standardize account numbers...');

    const accounts = await prisma.loanAccount.findMany({});
    console.log(`Found ${accounts.length} total loan accounts.`);

    let updatedCount = 0;

    for (const acc of accounts) {
        const lineNo = acc.lineNumber;
        const lineStr = String(lineNo);
        let newAccountNo = acc.accountNo;

        // Check if it's in the old format (starts with lineNumber and has 3 extra digits)
        if (acc.accountNo.startsWith(lineStr) && acc.accountNo.length === lineStr.length + 3) {
            const suffix = acc.accountNo.substring(lineStr.length);
            const numVal = parseInt(suffix, 10);
            if (!isNaN(numVal)) {
                newAccountNo = String(numVal);
            }
        } else {
            // If it doesn't match the standard prefix format, let's still ensure it is parsed as a number in the 1-999 range if possible
            const numVal = parseInt(acc.accountNo, 10);
            if (!isNaN(numVal) && numVal >= 1 && numVal <= 999) {
                newAccountNo = String(numVal);
            }
        }

        if (newAccountNo !== acc.accountNo) {
            console.log(`Updating Account ID ${acc.id}: ${acc.accountNo} -> ${newAccountNo}`);
            await prisma.loanAccount.update({
                where: { id: acc.id },
                data: { accountNo: newAccountNo }
            });
            updatedCount++;
        }
    }

    console.log(`\nMigration completed. Updated ${updatedCount} account numbers.`);
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });
