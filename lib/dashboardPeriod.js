export const DASHBOARD_PERIODS = {
    '7d': 'Últimos 7 días',
    '30d': 'Últimos 30 días',
    'this-month': 'Este mes',
    'last-month': 'Mes anterior'
}

const DEFAULT_PERIOD = '30d'
const DAY_MS = 24 * 60 * 60 * 1000
const COLOMBIA_OFFSET_MS = 5 * 60 * 60 * 1000

export function colombiaDayKey(date) {
    return new Date(date.getTime() - COLOMBIA_OFFSET_MS)
    .toISOString()
    .slice(0,10)
}

export function getDashboardPeriod(value, now = new Date()) {
    const period = typeof value === 'string' && Object.hasOwn(DASHBOARD_PERIODS, value)
    ? value
    : DEFAULT_PERIOD

    const today = new Date(`${colombiaDayKey(now)}T00:00:00.000Z`)
    const year = today.getUTCFullYear()
    const month = today.getUTCMonth()
    const firstOfThisMonth = Date.UTC(year, month, 1)

    let firstDay
    let afterLastDay = today.getTime() + DAY_MS

    switch (period) {
        case '7d':
            firstDay = today.getTime() - 6 * DAY_MS
            break
        case 'this-month':
            firstDay = firstOfThisMonth
            break
        case 'last-month':
            firstDay = Date.UTC(year, month - 1, 1)
            afterLastDay = firstOfThisMonth
            break
        default: 
            firstDay = today.getTime() - 29 * DAY_MS
    }

    const dayKeys = []

    for (let day = firstDay; day < afterLastDay; day += DAY_MS) {
        dayKeys.push(new Date(day).toISOString().slice(0, 10))
    }

    return {
        period,
        dayKeys,
        start: new Date(firstDay + COLOMBIA_OFFSET_MS),
        endExclusive: new Date(Math.min(
            afterLastDay + COLOMBIA_OFFSET_MS,
            now.getTime() + 1,
        ))
    }
}