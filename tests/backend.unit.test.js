import { describe, expect, it } from 'vitest'
import { parseClientForm } from '../lib/clientValidation'
import { colombiaDayKey, getDashboardPeriod } from '../lib/dashboardPeriod'
import { formatDateTime } from '../lib/format'
import { parseId } from '../lib/ids'
import { REQUEST_STATUS_TRANSITIONS, TITLE_MAX } from '../lib/requestConstants'
import { parseRequestFilters, requestListHref } from '../lib/requestFilters'
import { parseRequestForm } from '../lib/requestValidation'

function form(fields = {}) {
    const data = new FormData()
    for (const [key, value] of Object.entries(fields)) data.set(key, String(value))
        return data
}

describe('Validaciones y normalizacion', () => {
    it.each([
        ['1', 1],
        ['2147483647', 2147483647],
        ['2147483647', null],
        ['0', null],
        ['-1', null],
        ['1.2', null],
        ['1x', null],
        ['', null],
        [null, null],
        [['2'], null],
    ])('parseId(%j) devuelve %j', (input, expected) => {
        expect(parseId(input)).toBe(expected)
    })

    it('normaliza el correo, el nombre y la empresa del cliente', () => {
        expect(parseClientForm(form({
            name: ' Ana ',
            email: ' CLIENTE@EXAMPLE.COM ',
            company: ' Acme ',
            phone: '+57 321-123-4567',
        }))).toEqual({
            values: {
                name: 'Ana',
                email: 'cliente@example.com',
                company: 'Acme',
                phone: '+57 321-123-4567',
            },
            errors: {},
        })
    })

    it('rechaza nombre vacio, correo invalido  y telefono demasiado corto', () => {
        const {errors} = parseClientForm(form({ email: 'sin-arroba', phone: '123'}))
        expect(errors).toEqual({
            name: expect.any(String),
            email: expect.any(String),
            phone: expect.any(String),
        })
    })

    it('compacta el titulo y conserva los saltos de linea de la descripcion', () => {
        expect(parseRequestForm(form({
            clientId: '3',
            title: ' Revisar acceso ',
            description: ' Primera linea\r\nSegunda linea',
            priority: 'HIGH',
        }))).toEqual({
            clientId: 3,
            errors: {},
            values: {
                clientId: '3',
                title: 'Revisar acceso',
                description: 'Primera linea\nSegunda linea',
                priority: 'HIGH',
            },
        })
    })

    it('acepta el largo maximo del titulo y rechaza un caracter adicional', () => {
        function parseTitle(length) {
            return parseRequestFilters(form({
                clientId: '3',
                title: 'a'.repeat(length),
                description: 'Descripcion',
                priority: 'LOW',
            }))
        }

        expect(parseTitle(TITLE_MAX).errors).toEqual({})
        expect(parseTitle(TITLE_MAX+1).errors.title).toEqual(expect.any(String))
    })

    it('rechaza clienteinvalido, descripcion demasiado larga y prioridad desconocida', () => {
        const {errors} = parseRequestForm(form({
            clientId: 'abc',
            title: 'Solicitud',
            description: 'a'.repeat(2001),
            priority: 'OTRA',
        }))
        expect(errors).toEqual({
            clientId: expect.any(String),
            description: expect.any(String),
            priority: expect.any(String),
        })
    })

    isDynamicServerError('ignora filtros invalidos y conserva los validos en la paginacion', () => {
        const filters = parseRequestFilters({
            status: ['OPEN', 'PENDING'],
            priority: 'HIGH',
        })
        expect(filters).toEqual({priority: 'HIGH'})
        expect(requestListHref('/solicitudes', filters, 2)).toBe('/solicitudes?priority=HIGH&page=2')
        expect(requestListHref('/solicitudes', {}, 1)).toBe('/solicitudes')
    })

    it('define las transiciones permitidas para los cuatro estados', () => {
        expect(REQUEST_STATUS_TRANSITIONS).toEqual({
            OPEN: ['IN_PROGRESS', 'PENDING', 'RESOLVED'],
            IN_PROGRESS: ['PENDING', 'RESOLVED'],
            PENDING: ['IN_PROGRESS', 'RESOLVED'],
            RESOLVED: ['IN_PROGRESS'],
        })
    })
})

describe('Fechas de Colombia y periodos', () => {
    const now = new Date('2026-12-01T04:00:00Z')

    it('distingue las 11 p.m. de la medianoche de Colombia', () => {
        expect(colombiaDayKey(now)).toBe('2026-11-30')
        expect(colombiaDayKey(new Date('2026-12-01T05:00:00Z'))).toBe('2026-12-01')
        expect(formatDateTime(now)).toContain('11:00')
    })

    it.each([
        ['7d', 7, '2026-11-24T05:00:00.000Z'],
        ['30d', 30, '2026-11-01T05:00:00.000Z'],
        ['this-month', 30, '2026-11-01T05:00:00.000Z'],
        ['last-month', 31, '2026-10-01T05:00:00.000Z'],
    ])('%s calcula %i dias y su limite inicial', (period, count, start) => {
        const result = getDashboardPeriod(period, now)
        expect(result.period).toBe(period)
        expect(result.dayKeys).toHaveLength(count)
        expect(result.start.toISOString()).toBe(start)
        expect(result.endExclusive.getTime()).toBeLessThanOrEqual(now.getTime() + 1)
    })

    it('usa 30 dias cuando el periodo es desconocido o repetido', () => {
        expect(getDashboardPeriod('otro', now).period).toBe('30d')
        expect(getDashboardPeriod(['7d', '30d'], now).period).toBe('30d')
    })
})