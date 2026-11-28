import { Suspense } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { prisma } from '../../../lib/prisma'
import { STATUSES } from '../../../lib/requestConstants'
import { adminGuard } from '../_components/adminGuard'
import ui from '../_components/ui.module.css'
import { StatusBadge } from '../solicitudes/RequestBadges'
import styles from './dashboard.module.css'

const countFormatter = new Intl.NumberFormat('es-CO', {
    useGrouping: 'always',
})

async function DashboardContent() {
    const denied = await adminGuard()
    if (denied) return denied

    const groups = await prisma.serviceRequest.groupBy({
        by: ['status'],
        _count: {_all: true}
    })

    const countsByStatus = new Map(
        groups.map(({status, _count}) => [status, _count._all]),
    )
    const total = groups.reduce((sum, group) => sum + group._count._all, 0)

    return (
        <>
            <h1 className={ui.title}>Dashboard</h1>
            <section className={`${ui.card} ${ui.section}`} aria-labelledby='request-total-title'>
                <h2 id='request-total-title' className={styles.metricTitle}>
                    Total de solicitudes
                </h2>
                <p className={styles.total}>{countFormatter.format(total)}</p>

                <dl className={styles.statusGrid} aria-label='Solicitudes por estado'>
                    {STATUSES.map((status) => (
                        <div key={status} className={styles.statusItem}>
                            <dt><StatusBadge status={status}></StatusBadge></dt>
                            <dd>{countFormatter.format(countsByStatus.get(status) ?? 0)}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            {total === 0 && (
                <section className={`${ui.card} ${ui.section} ${ui.emptystate}`}>
                    <p className={ui.emptyTitle}>Aún no hay solicitudes</p>
                    <Link href="/solicitudes/nueva" className={ui.primaryLink}>
                        <Plus size={16} aria-hidden="true"></Plus>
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
            <DashboardContent></DashboardContent>
        </Suspense>
    )
}