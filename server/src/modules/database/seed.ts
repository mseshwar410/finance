import { appConfig } from '~/configs';
import { seedRolesAndPermissions } from './seedRolesAndPermissions';

export async function seedDatabase() {
    const allowSeed = appConfig.database.sql.allowSeed;

    if (allowSeed) {
        await Promise.all([seedRolesAndPermissions()]);
    }
}

// Run as standalone script when called directly
if (require.main === module) {
    console.log('Running database seed...');
    seedRolesAndPermissions()
        .then(() => {
            console.log('✅ Seed completed successfully!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('❌ Seed failed:', error);
            process.exit(1);
        });
}
