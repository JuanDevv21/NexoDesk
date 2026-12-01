import { defineConfig } from 'vitest/config'
import { assertTestDatabase } from './scripts/test-database.mjs'


assertTestDatabase(process.env.TEST_DATABASE_URL)

if (
    process.env.NODE_ENV !== 'test' ||
    process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL
) {
    throw new Error('Ejecuta la suite con npm test, npm run test:watch o npm run test:coverage')
}

export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/backend.*.test.js'],
        fileParallelism: false,
        testTimeout: 10_000,
        hookTimeout: 15_000,
        coverage: {
            provider: 'v8',
            include: ['lib/**/*.js', 'app/**/actions.js'],
            reporter: ['text', 'html', 'lcov'],
            thresholds: { lines: 70},
        },
    },
})