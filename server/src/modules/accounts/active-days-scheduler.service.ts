import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ActiveDaysSchedulerService implements OnApplicationBootstrap {
    private readonly logger = new Logger(ActiveDaysSchedulerService.name);

    constructor(private readonly prisma: PrismaService) {}

    onApplicationBootstrap() {
        this.logger.log('Application started. Running active days update in background...');
        setImmediate(async () => {
            try {
                await this.updateActiveDays();
            } catch (err: any) {
                this.logger.error(`Background active days update failed: ${err.message}`);
            }
        });
    }

    // Run every day at 18:35 UTC (which is 00:05 IST)
    @Cron('35 18 * * *')
    async handleDailyUpdate() {
        this.logger.log('Running scheduled daily update of active loan days...');
        await this.updateActiveDays();
    }

    private toISTDateParts(d: Date) {
        const istTime = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
        return {
            year: istTime.getUTCFullYear(),
            month: istTime.getUTCMonth(),
            day: istTime.getUTCDate()
        };
    }

    private toISTMidnightUTC(d: Date) {
        const { year, month, day } = this.toISTDateParts(d);
        return new Date(Date.UTC(year, month, day));
    }

    async updateActiveDays() {
        try {
            const d2 = this.toISTMidnightUTC(new Date());
            const updatedCount = await this.prisma.$executeRaw`
                UPDATE loan_accounts
                SET noOfDays = GREATEST(0, FLOOR(TIMESTAMPDIFF(SECOND, openDate, ${d2}) / 86400))
                WHERE status = 'ACTIVE'
                  AND (
                    noOfDays IS NULL
                    OR noOfDays <> GREATEST(0, FLOOR(TIMESTAMPDIFF(SECOND, openDate, ${d2}) / 86400))
                  )
            `;

            this.logger.log(`Active loan days update completed. Updated ${updatedCount} active accounts.`);
        } catch (error) {
            this.logger.error('Failed to update active loan days:', error);
        }
    }
}
