import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const tz: any[] = await prisma.$queryRaw`SELECT @@global.time_zone as global_tz, @@session.time_zone as session_tz, @@system_time_zone as system_tz`;
    console.log('Database Timezones:', tz[0]);

    // Let's also check the raw string stored in the database for the active and closed 1002 accounts
    const rawAccounts: any[] = await prisma.$queryRaw`SELECT id, accountNo, openDate, createdAt, updatedAt FROM loan_accounts WHERE accountNo = '1002'`;
    console.log('\nRaw DB Values for account 1002:');
    for (const r of rawAccounts) {
        console.log(r);
    }
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });
