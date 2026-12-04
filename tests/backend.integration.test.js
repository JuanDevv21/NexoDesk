import { sendPasswordResetEmail } from '@/lib/mail'
import bcrypt from 'bcryptjs'
import { revalidatePath } from 'next/cache'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const runtime = vi.hoisted(() => ({
    cookies: new Map(),
    afterResponse: [],
    sendEmail: vi.fn(),
}))

vi.mock('next/headers', () => ({
    cookies: async () => ({
        get: (name) => runtime.cookies.has(name)
            ? {value: runtime.cookies.has(name)}
            : undefined,
        set: (name, value) => runtime.cookies.set(name, value),
        delete: (name) => runtime.cookies.delete(name),
    }),
}))

vi.mock('next/navigation', () => ({
    redirect: (path) => {throw new Error(`REDIRECT:${path}`)},
}))

vi.mock('next/cache', () => ({
    revalidatePath: vi.fn(),
}))

vi.mock('next/server', () => ({
    after: (callback) => runtime.afterResponse.push(callback),
}))

vi.mock('../lib/mail', () => ({
    sendPasswordResetEmail: runtime.sendEmail,
}))