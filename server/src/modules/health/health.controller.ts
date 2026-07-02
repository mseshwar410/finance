import { Controller, Get, ServiceUnavailableException, VERSION_NEUTRAL } from '@nestjs/common';
import { SkipResTransform } from '~/common';
import { PrismaService } from '../database/prisma.service';

@Controller({
    path: 'hc',
    version: VERSION_NEUTRAL
})
export class HealthController {
    constructor(private readonly prisma: PrismaService) {}

    @Get()
    @SkipResTransform()
    async check() {
        const dbHealthy = await this.prisma.healthCheck();

        if (dbHealthy) {
            return {
                status: 'ok',
                timestamp: new Date().toISOString(),
                database: 'connected'
            };
        }

        throw new ServiceUnavailableException({
            status: 'error',
            timestamp: new Date().toISOString(),
            database: 'disconnected'
        });
    }
}
