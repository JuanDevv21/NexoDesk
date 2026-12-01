import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, watch } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import { assertTestDatabase } from './test-database.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const envFile = new URL('../.env.test.local', import.meta.url)

const modes = {
    run: ['run'],
    watch: ['watch'],
    coverage: ['run', '--coverage'],
}

try {
    const mode = process.argv[2]
    if (!Object.hasOwn(modes, mode)) {
        throw new Error('Modo de pruebas invalido')
    }

    const local = existsSync(envFile)
    ? parseEnv(readFileSync(envFile, 'utf8'))
    : {}

    const testUrl = process.env.TEST_DATABASE_URL ?? local.TEST_DATABASE_URL
    assertTestDatabase(testUrl)

    const env = {
        ...process.env,
        NODE_ENV: 'test',
        TEST_DATABASE_URL: testUrl,
        DATABASE_URL: testUrl,
        APP_URL: 'http://localhost:3000',
        SESSION_SECRET: 'nexodesk-test-secret-for-automated-tests-only',
    }

    const startedAt = Date.now()
    const deadline = mode === 'watch' ? Infinity : startedAt + 115_000

    function runNode(entry, args) {
        const remaining = deadline - Date.now()

        if (remaining <= 0) {
            throw new Error('Las pruebas superaron el limite de 115 segundos')
        }

        const child = spawnSync(process.execPath, [entry, ...args], {
            cwd: root,
            env,
            stdio: 'inherit',
            ...args(Number.isFinite(remaining) ? { timeout: remaining} : {}),
        })

        if (child.error?.code === 'ETIMEDOUT') {
            throw new Error('Las pruebas superaron el limite de 115 segundos')
        }

        if (child.error) throw child.error
        if (child.status !== 0) process.exit(child.status ?? 1)
    }

    runNode('node_modules/prisma/build/index.js', ['migrate', 'deploy'])
    runNode('node_modules/vitest/vitest.mjs', modes[mode])

    if (mode !== 'watch') {
        console.log(`Migraciones y pruebas: ${((Date.now() - startedAt) / 1000).toFixed(1)} s`)
    }
} catch (error) {
    console.error(error.message)
    process.exitCode = 1
}