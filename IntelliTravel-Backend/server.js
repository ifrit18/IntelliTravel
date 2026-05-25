/**
 * server.js — IntelliTravel Backend Entry Point
 *
 * Startup order:
 * 1. Load .env
 * 2. Run DB migrations (CREATE TABLE IF NOT EXISTS)
 * 3. Run DB seed (insert demo data if empty)
 * 4. Start HTTP server
 */
require('dotenv').config();

const app = require('./src/app');
const { runMigrations } = require('./src/db/migrate');
const { runSeed }       = require('./src/db/seed');

const PORT = process.env.PORT || 3001;

async function main() {
    try {
        // Step 1: Run migrations
        runMigrations();

        // Step 2: Seed demo data
        runSeed();

        // Step 3: Start server
        app.listen(PORT, () => {
            console.log(`\n🚀 IntelliTravel API running at http://localhost:${PORT}`);
            console.log(`   Health check: http://localhost:${PORT}/api/health`);
            console.log(`   Packages:     http://localhost:${PORT}/api/packages`);
            console.log(`   Chat:         http://localhost:${PORT}/api/chat/message  [POST]\n`);
        });
    } catch (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
}

main();
