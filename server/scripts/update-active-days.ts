// import * as fs from 'fs';
// import * as path from 'path';
import { PrismaClient } from '@prisma/client';

// // Load DATABASE_URL from JSON config since this project uses JSON-based env files
// const env = process.env.NODE_ENV || 'development';
// const configPath = path.resolve(__dirname, '..', 'envs', `${env}.json`);
// const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
// const { host, port, username, password, database } = config.database.sql;
// process.env.DATABASE_URL = `mysql://${username}:${encodeURIComponent(password)}@${host}:${port}/${database}`;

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
    console.log('Starting daily update of active loan days...');
    const activeAccounts = await prisma.loanAccount.findMany({
        where: { status: 'ACTIVE' }
    });

    const d2 = toISTMidnightUTC(new Date());

    let updatedCount = 0;
    for (const acc of activeAccounts) {
        const d1 = new Date(acc.openDate); // already normalized to UTC midnight in DB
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
