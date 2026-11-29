import { Suspense } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { prisma } from '../../../lib/prisma'
import { STATUSES } from '../../../lib/requestConstants'
import { adminGuard } from '../_components/adminGuard'
import ui from '../_components/ui.module.css'
import { StatusBadge } from '../solicitudes/RequestBadges'
import styles from './dashboard.module.css'

const PENDING_STATUSES = ['OPEN', 'IN_PROGRESS', 'PENDING']

const countFormatter = new Intl.NumberFormat('es-CO', {
    useGrouping: 'always',
})

const percentFormatter = new Intl.NumberFormat('es-CO', {
    style: 'percent',
    maximumFractionDigits: 1,
})

async function DashboardContent() {
    const denied = await adminGuard()
    if (denied) return denied

    const groups = await prisma.serviceRequest.groupBy({
        by: ['status'],
        _count: {
            _all: true,
            assignedToId: true,
        },
    })

    const countsByStatus = new Map(
        groups.map(({ status, _count }) => [status, _count]),
    )

    const total = groups.reduce((sum, { _count }) => sum + _count._all, 0)

    const pending = PENDING_STATUSES.reduce((sum, status) => {
        return sum + (countsByStatus.get(status)?._all ?? 0)
    }, 0)

    const unassignedPending = PENDING_STATUSES.reduce((sum, status) => {
        const counts = countsByStatus.get(status)
        return counts ? sum + counts._all - counts.assignedToId : sum
    }, 0)

    const pendingRatio = total === 0 ? 0 : pending / total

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
                            <dd>{countFormatter.format(countsByStatus.get(status)?._all ?? 0)}</dd>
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
                <p className={ui.muted}>{percentFormatter.format(pendingRatio)} del total</p>

                {pending === 0 && (
                    <p className={ui.section}>Estás al día. No hay solicitudes por resolver.</p>
                )}

                <dl className={styles.statusGrid} aria-label="Desglose de solicitudes pendientes">
                    {PENDING_STATUSES.map((status) => (
                        <div key={status} className={styles.statusItem}>
                            <dt><StatusBadge status={status} /></dt>
                            <dd>{countFormatter.format(countsByStatus.get(status)?._all ?? 0)}</dd>
                        </div>
                    ))}
                </dl>

                <p className={unassignedPending > 0
                    ? styles.unassignedWarning
                    : `${ui.section} ${ui.muted}`}
                >
                    Sin responsable: <strong>{countFormatter.format(unassignedPending)}</strong>
                </p>
            </section>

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

export default function DashboardPage() {
    return (
        <Suspense fallback={<p className={ui.muted}>Cargando...</p>}>
            <DashboardContent />
        </Suspense>
    )
}