import { Suspense } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { prisma } from '../../../lib/prisma'
import { STATUSES } from '../../../lib/requestConstants'
import { adminGuard } from '../_components/adminGuard'
import ui from '../_components/ui.module.css'
import { StatusBadge } from '../solicitudes/RequestBadges'
import RequestPeriodStats from './RequestPeriodStats'
import RequestWorkload from './RequestWorkload'
import styles from './dashboard.module.css'

const PENDING_STATUSES = ['OPEN', 'IN_PROGRESS', 'PENDING']

const countFormatter = new Intl.NumberFormat('es-CO', {
    useGrouping: 'always',
})

const percentFormatter = new Intl.NumberFormat('es-CO', {
    style: 'percent',
    maximumFractionDigits: 1,
})

const nameCollator = new Intl.Collator('es-CO', {
    sensitivity: 'base',
})

async function DashboardContent({ searchParams }) {
    const denied = await adminGuard()
    if (denied) return denied

    const { period } = await searchParams

    const [groups, users] = await prisma.$transaction([
        prisma.serviceRequest.groupBy({
            by: ['assignedToId', 'status'],
            _count: { _all: true },
        }),
        prisma.user.findMany({
            where: {
                OR: [
                    { role: 'EMPLOYEE', active: true },
                    { assignedRequests: { some: {} } },
                ],
            },
            select: { id: true, name: true, active: true },
        }),
    ], { isolationLevel: 'RepeatableRead' })

    const countsByStatus = new Map()
    const countsByAssignee = new Map()
    let total = 0

    for (const { assignedToId, status, _count } of groups) {
        const count = _count._all
        total += count

        const previousCount = countsByStatus.get(status) ?? 0
        countsByStatus.set(status, previousCount + count)

        const assigneeCounts = countsByAssignee.get(assignedToId) ?? {}
        assigneeCounts[status] = count
        countsByAssignee.set(assignedToId, assigneeCounts)
    }

    const pending = PENDING_STATUSES.reduce(
        (sum, status) => sum + (countsByStatus.get(status) ?? 0),
        0,
    )
    const pendingRatio = total === 0 ? 0 : pending / total

    function buildRow({ id, name, active }) {
        const counts = countsByAssignee.get(id) ?? {}

        return {
            id,
            name,
            active,
            counts,
            total: STATUSES.reduce(
                (sum, status) => sum + (counts[status] ?? 0),
                0,
            ),
            unresolved: PENDING_STATUSES.reduce(
                (sum, status) => sum + (counts[status] ?? 0),
                0,
            ),
        }
    }

    const unassignedRow = buildRow({
        id: null,
        name: 'Sin asignar',
        active: true,
    })
    const unassignedPending = unassignedRow.unresolved

    const assigneeRows = users.map(buildRow)
    const maxWorkload = assigneeRows.reduce(
        (max, row) => Math.max(max, row.unresolved),
        0,
    )

    const workloadRows = [...assigneeRows, unassignedRow].sort(
        (a, b) => b.unresolved - a.unresolved || nameCollator.compare(a.name, b.name),
    )

    return (
        <>
            <h1 className={ui.title}>Dashboard</h1>

            <section
                className={`${ui.card} ${ui.section}`}
                aria-labelledby="request-total-title"
            >
                <h2 id="request-total-title" className={styles.metricTitle}>
                    Total de solicitudes
                </h2>

                <p className={styles.total}>{countFormatter.format(total)}</p>

                <dl className={styles.statusGrid} aria-label="Solicitudes por estado">
                    {STATUSES.map((status) => (
                        <div key={status} className={styles.statusItem}>
                            <dt><StatusBadge status={status} /></dt>
                            <dd>{countFormatter.format(countsByStatus.get(status) ?? 0)}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            <section
                className={`${ui.card} ${ui.section}`}
                aria-labelledby="pending-requests-title"
            >
                <h2 id="pending-requests-title" className={styles.metricTitle}>
                    Solicitudes pendientes
                </h2>

                <p className={styles.total}>{countFormatter.format(pending)}</p>
                <p className={ui.muted}>
                    {percentFormatter.format(pendingRatio)} del total
                </p>

                {pending === 0 && (
                    <p className={ui.section}>
                        Estás al día. No hay solicitudes por resolver.
                    </p>
                )}

                <dl
                    className={styles.statusGrid}
                    aria-label="Desglose de solicitudes pendientes"
                >
                    {PENDING_STATUSES.map((status) => (
                        <div key={status} className={styles.statusItem}>
                            <dt><StatusBadge status={status} /></dt>
                            <dd>{countFormatter.format(countsByStatus.get(status) ?? 0)}</dd>
                        </div>
                    ))}
                </dl>

                <p
                    className={unassignedPending > 0
                        ? styles.unassignedWarning
                        : `${ui.section} ${ui.muted}`}
                >
                    Sin responsable: <strong>{countFormatter.format(unassignedPending)}</strong>
                </p>
            </section>

            <RequestWorkload
                rows={workloadRows}
                total={total}
                maxWorkload={maxWorkload}
                countFormatter={countFormatter}
            />

            <RequestPeriodStats periodParam={period} />

            {total === 0 && (
                <section className={`${ui.card} ${ui.section} ${ui.emptyState}`}>
                    <p className={ui.emptyTitle}>Aún no hay solicitudes</p>
                    <Link href="/solicitudes/nueva" className={ui.primaryLink}>
                        <Plus size={16} aria-hidden="true" />
                        Crear la primera solicitud
                    </Link>
                </section>
            )}
        </>
    )
}

export default function DashboardPage({ searchParams }) {
    return (
        <Suspense fallback={<p className={ui.muted}>Cargando...</p>}>
            <DashboardContent searchParams={searchParams} />
        </Suspense>
    )
}