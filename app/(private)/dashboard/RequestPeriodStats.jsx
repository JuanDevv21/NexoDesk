import Form from 'next/form'
import { prisma } from '../../../lib/prisma'
import {
    colombiaDayKey,
    DASHBOARD_PERIODS,
    getDashboardPeriod,
} from '../../../lib/dashboardPeriod'
import { PRIORITIES } from '../../../lib/requestConstants'
import ui from '../_components/ui.module.css'
import { PriorityBadge } from '../solicitudes/RequestBadges'
import styles from './dashboard.module.css'

const countFormatter = new Intl.NumberFormat('es-CO', {userGrouping: 'always'})

const dayFormatter = new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
})

function formatDay(key) {
    return dayFormatter.format(new Date(`${key}T00:00:00.000Z`))
}

function formatDuration(miliseconds) {
    if (miliseconds === null) return '-'
    if (miliseconds < 60_000) return 'Menos de 1 min'

    const totalMinutes = Math.round(miliseconds / 60_000)
    const days = Math.floor(totalMinutes / 1440)
    const hours = Math.floor((totalMinutes % 1440) / 60)
    const minutes = totalMinutes % 60

    return [
        days ? `${countFormatter.format(days)}d` : '',
        hours ? ` ${hours}h` : '',
        minutes ? ` ${minutes}min` : '',
    ].filter(Boolean).join('')
}

export default async function RequestPeriodStats({periodParam}) {
    const {period, dayKeys, start, endExclusive} = getDashboardPeriod(periodParam)
    const dateRange = {gte: start, lt: endExclusive}

    const [createdRequests, resolvedRequests] = await prisma.$transaction([
        prisma.serviceRequest.findMany({
            where: {createdAt: dateRange},
            select: { createdAt: true, priority: true},
        }),

        prisma.serviceRequest.findMany({
            where: {
                status: "RESOLVED",
                resolvedAt: dateRange,
            },
            select: {
                createdAt: true, resolvedAt: true
            },
        }),
    ], {isolationLevel: 'RepeatableRead'})

    const daily = new Map(
        dayKeys.map((day) => [day, {day, created: 0, resolved: 0}]),
    )

    const countsByPriority = new Map(PRIORITIES.map((priority) => [priority, 0]))

    for (const request of createdRequests) {
        daily.get(colombiaDayKey(request.createdAt)).created += 1
        countsByPriority.set(
            request.priority,
            countsByPriority.get(request.priority) + 1
        )
    }

    let totalResolutionTime = 0

    for (const request of resolvedRequests) {
        daily.get(colombiaDayKey(request.resolvedAt)).resolved += 1
        totalResolutionTime += request.resolvedAt.getTime() - request.createdAt.getTime()
    }

    const averageResolutionTime = resolvedRequests.length === 0
    ? null
    : totalResolutionTime / resolvedRequests.length

    const dailyCounts = [...daily.values()]
    const maxDailyCount = dailyCounts.reduce(
        (max, {created, resolved}) => Math.max(max, created, resolved),
        0,
    )

    return (
        <section className={`${ui.card} ${ui.section}`} aria-labelledby='request-period-title'>
            <h2 id='request-period-title' className={styles.metricTable}>
                Estadisticas por periodo
            </h2>

            <Form key={period} action="/dashboard" className={styles.periodForm}>
                <div className={ui.field}>
                    <label htmlFor='dashboard-period'>Periodo</label>
                    <select id='dashboard-period' name='period' defaultValue={period}>
                        {Object.entries(DASHBOARD_PERIODS).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </select>
                </div>
                <button type='submit' className={ui.button}>Aplicar</button>
            </Form>

            <dl className={styles.statusGrid}>
                <div className={styles.statusItem}>
                    <dt>Solicitudes creadas</dt>
                    <dd>{countFormatter.format(createdRequests.length)}</dd>
                </div>

                <div className={styles.statusItem}>
                    <dt>Solicitudes resueltas</dt>
                    <dd>{countFormatter.format(resolvedRequests.length)}</dd>
                </div>

                <div className={styles.statusItem}>
                    <dt>Tiempo promedio de resolucion</dt>
                    <dd>{formatDuration(averageResolutionTime)}</dd>
                </div>
            </dl>

            <div className={ui.section}>
                <h3 className={styles.metricTable}>Solicitudes creadas por prioridad</h3>
            
                <dl className={styles.statusGrid}>
                    {PRIORITIES.map((priority) => (
                        <div className={styles.statusItem} key={priority}>
                            <dt><PriorityBadge priority={priority}></PriorityBadge></dt>
                            <dd>{countFormatter.format(countsByPriority.get(priority))}</dd>
                        </div>
                    ))}
                </dl>
            </div>

            <div className={ui.section}>
                <h3 className={styles.metricTable}>Actividad diaria</h3>
                
                {maxDailyCount === 0 ? (
                    <p className={ui.muted}>
                        No se crearon ni se resolvieron solicitudes en este periodo
                    </p>
                ) : (
                    <>
                        <div className={styles.periodLegend} aria-hidden='true'>
                            <span className={styles.createdLegend}>Creadas</span>
                            <span className={styles.resolvedLegend}>Resueltas</span>
                        </div>

                        <div
                        className={styles.periodChartScroll}
                        role='region'
                        aria-label='Gráfica de solicitudes creadas y resueltas por día'
                        tabIndex={0}>
                            <ul className={styles.periodChart}>
                                {dailyCounts.map(({day, created, resolved}) => (
                                    <li key={day} className={styles.periodDay}>
                                        <div className={styles.periodBars}>
                                            <div className={styles.periodBarSlot}>
                                                <div className={`${styles.periodBar} ${styles.createdBar}`} style={{ height: `${created / maxDailyCount * 100}%`}}>
                                                    <span className={styles.periodBarCount}>
                                                        <span className={styles.visuallyHidden}>Creadas:</span>
                                                        {countFormatter.format(created)}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className={styles.periodBarSlot}>
                                                <div
                                                className={`${styles.periodBar} ${styles.resolvedBar}`}
                                                style={{ height: `${resolved / maxDailyCount * 100}%`}}>
                                                    <span className={styles.periodBarCount}>
                                                        <span className={styles.visuallyHidden}>Resueltas:</span>
                                                        {countFormatter.format(resolved)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <time dateTime={day}>{formatDay(day)}</time>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </>
                )}
            </div>
        </section>
    )
}