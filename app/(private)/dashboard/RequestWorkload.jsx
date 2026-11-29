import { STATUSES } from '../../../lib/requestConstants'
import ui from '../_components/ui.module.css'
import { StatusBadge } from '../solicitudes/RequestBadges'
import styles from './dashboard.module.css'

export default function RequestWorkload({rows, total, maxWorkload, countFormatter}) {
    return (
        <section className={`${ui.card} ${ui.section}`} aria-labelledby='request-workload-title'>
            <h2 id='request-workload-title' className={styles.metricTitle}>
                Solicitudes por responsable
            </h2>

            {total === 0 ? (
                <p className={`${ui.muted} ${ui.section}`}>
                    Todavía no hay solicitudes para mostrar en la distribución
                </p>
            ) : (
                <div className={`${ui.tableWrap} ${styles.workloadTableWrap}`}>
                    <table className={`${ui.table} ${styles.workloadTable}`}>
                        <thead>
                            <tr>
                                <th scope='col'>Responsable</th>
                                <th scope='col'>Total</th>
                                {STATUSES.map((status) => (
                                    <th key={status} scope='col'>
                                        <StatusBadge status={status}></StatusBadge>
                                    </th>
                                ))}
                                <th scope='col'>Sin resolver</th>
                            </tr>
                        </thead>

                        <tbody>
                            {rows.map((row) => {
                                const showBar = row.id !== null
                                const barWidth = maxWorkload === 0
                                ? 0
                                : (row.unresolved / maxWorkload) * 100

                                return (
                                    <tr key={row.id ?? 'unassigned'}>
                                        <th scope='row' className={styles.workloadName}>
                                            {row.name}
                                            {!row.active && (
                                                <span className={`${ui.muted} ${styles.inactive}`}>
                                                    Inactivo
                                                </span>
                                            )}
                                        </th>

                                        <td>{countFormatter.format(row.total)}</td>

                                        {STATUSES.map((status) => (
                                            <td key={status}>
                                                {countFormatter.format(row.counts[status] ?? 0)}
                                            </td>
                                        ))}
                                        
                                        <td>
                                            <div className={styles.workloadCell}>
                                                <strong>{countFormatter.format(row.unresolved)}</strong>
                                                {showBar && (
                                                    <div className={styles.workloadTrack} aria-hidden='true'>
                                                        <div className={styles.workloadFill} style={{ width: `${barWidth}%`}}>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    )
}