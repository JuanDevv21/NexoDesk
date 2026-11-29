import { Suspense } from 'react'
import Link from 'next/link'
import { ArrowRight, Plus } from 'lucide-react'
import { getCurrentUser } from '../../lib/auth'
import { prisma } from '../../lib/prisma'
import ui from './_components/ui.module.css'
import styles from './home.module.css'

const countFormatter = new Intl.NumberFormat('es-CO', {
    useGrouping: 'always',
})

async function Welcome() {
    const user = await getCurrentUser()

    if (!user) {
        return <p>Tu sesión ya no es válida. Cierra sesión e inicia de nuevo.</p>
    }

    const isAdmin = user.role === 'ADMIN'
    const openCount = await prisma.serviceRequest.count({
        where: {
            status: { not: 'RESOLVED' },
            assignedToId: isAdmin ? null : user.id,
        },
    })

    const roleLabel = isAdmin ? 'Administrador' : 'Empleado'
    const metricLabel = isAdmin
        ? 'Solicitudes pendientes sin responsable'
        : 'Tus solicitudes por resolver'
    const emptyMessage = isAdmin
        ? 'No hay solicitudes pendientes sin responsable.'
        : 'Estás al día con tus solicitudes.'

    return (
        <>
            <section className={styles.hero} aria-labelledby="home-title">
                <div className={styles.intro}>
                    <p className={styles.role}>{roleLabel}</p>
                    <h1 id="home-title" className={styles.title}>
                        Hola, {user.name}
                    </h1>

                    <p className={styles.description}>
                        {isAdmin
                            ? 'Consulta la carga del equipo y revisa qué solicitudes necesitan atención.'
                            : 'Revisa tus solicitudes asignadas y continúa con las que están por resolver.'}
                    </p>

                    <div className={styles.actions}>
                        <Link
                            href={isAdmin ? '/dashboard' : '/mis-solicitudes'}
                            className={ui.primaryLink}
                            prefetch={false}
                        >
                            {isAdmin ? 'Ver dashboard' : 'Ver mis solicitudes'}
                            <ArrowRight size={16} aria-hidden="true" />
                        </Link>

                        {isAdmin && (
                            <Link href="/solicitudes/nueva" className={ui.secondaryLink}>
                                <Plus size={16} aria-hidden="true" />
                                Nueva solicitud
                            </Link>
                        )}
                    </div>
                </div>

                <div className={styles.metric}>
                    <dl className={styles.metricList}>
                        <dt className={styles.metricLabel}>{metricLabel}</dt>
                        <dd className={styles.metricValue}>
                            {countFormatter.format(openCount)}
                        </dd>
                    </dl>

                    {openCount === 0 && (
                        <p className={styles.metricMessage}>{emptyMessage}</p>
                    )}
                </div>
            </section>

            <section className={styles.workflow} aria-labelledby="workflow-title">
                <h2 id="workflow-title" className={styles.workflowTitle}>
                    Cada solicitud tiene un siguiente paso
                </h2>

                <p className={styles.workflowDescription}>
                    En NexoDesk centralizamos las solicitudes de los clientes para
                    que el equipo pueda darles seguimiento y retomar la atención
                    con todo el contexto.
                </p>

                <ol className={styles.workflowSteps} role="list">
                    <li className={styles.workflowStep}>
                        <h3>Registra</h3>
                        <p>Deja claro qué necesita el cliente y cuál es su prioridad.</p>
                    </li>

                    <li className={styles.workflowStep}>
                        <h3>Da seguimiento</h3>
                        <p>
                            Revisa quién es el responsable y usa los comentarios
                            para dejar constancia del avance.
                        </p>
                    </li>

                    <li className={styles.workflowStep}>
                        <h3>Resuelve</h3>
                        <p>
                            Marca la solicitud como resuelta cuando termine la
                            atención. Si el cliente necesita más ayuda, reábrela
                            para continuar.
                        </p>
                    </li>
                </ol>
            </section>
        </>
    )
}

export default function HomePage() {
    return (
        <Suspense fallback={<p className={ui.muted}>Cargando...</p>}>
            <Welcome />
        </Suspense>
    )
}