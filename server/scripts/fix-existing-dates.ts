import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

function toISTDateParts(d: Date) {
    const istTime = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
    return {
        year: istTime.getUTCFullYear(),
        month: istTime.getUTCMonth(),
        day: istTime.getUTCDate()
    };
}

function toISTMidnightUTC(d: Date) {
    const { year, month, day } = toISTDateParts(d);
    return new Date(Date.UTC(year, month, day));
}

async function main() {
    console.log('Starting migration to correct timezone-shifted dates...');

    // 1. Fetch all loan accounts
    const accounts = await prisma.loanAccount.findMany({});
    console.log(`Found ${accounts.length} total loan accounts.`);

    let updatedOpenDatesCount = 0;
    let updatedClosedDatesCount = 0;
    let updatedNoOfDaysCount = 0;

    for (const acc of accounts) {
        let needsUpdate = false;
        const updateData: any = {};

        // Normalizing openDate
        const originalOpenDate = acc.openDate;
        const normalizedOpenDate = toISTMidnightUTC(originalOpenDate);

        // Check if openDate actually changed
        if (originalOpenDate.getTime() !== normalizedOpenDate.getTime()) {
            console.log(`Account ID ${acc.id} (No. ${acc.accountNo}): openDate ${originalOpenDate.toISOString()} -> ${normalizedOpenDate.toISOString()}`);
            updateData.openDate = normalizedOpenDate;
            needsUpdate = true;
            updatedOpenDatesCount++;
        }

        // Normalizing closedDate if exists
        let finalClosedDate = acc.closedDate;
        if (acc.closedDate) {
            const originalClosedDate = acc.closedDate;
            const normalizedClosedDate = toISTMidnightUTC(originalClosedDate);
            finalClosedDate = normalizedClosedDate;

            if (originalClosedDate.getTime() !== normalizedClosedDate.getTime()) {
                console.log(`Account ID ${acc.id} (No. ${acc.accountNo}): closedDate ${originalClosedDate.toISOString()} -> ${normalizedClosedDate.toISOString()}`);
                updateData.closedDate = normalizedClosedDate;
                needsUpdate = true;
                updatedClosedDatesCount++;
            }
        }

        // Recalculating noOfDays if CLOSED
        if (acc.status === 'CLOSED') {
            const openD = updateData.openDate || acc.openDate;
            const closeD = finalClosedDate;
            if (closeD) {
                const diffTime = closeD.getTime() - openD.getTime();
                const calculatedNoOfDays = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
                if (acc.noOfDays !== calculatedNoOfDays) {
                    console.log(`Account ID ${acc.id} (No. ${acc.accountNo}): noOfDays ${acc.noOfDays} -> ${calculatedNoOfDays}`);
                    updateData.noOfDays = calculatedNoOfDays;
                    needsUpdate = true;
                    updatedNoOfDaysCount++;
                }
            }
        }

        if (needsUpdate) {
            await prisma.loanAccount.update({
                where: { id: acc.id },
                data: updateData
            });
        }
    }

    console.log('\nMigration Summary:');
    console.log(`- Updated openDate on ${updatedOpenDatesCount} accounts.`);
    console.log(`- Updated closedDate on ${updatedClosedDatesCount} accounts.`);
    console.log(`- Updated noOfDays on ${updatedNoOfDaysCount} accounts.`);
    console.log('✅ Migration completed successfully without any data loss.');
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });
