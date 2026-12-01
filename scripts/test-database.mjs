export function assertTestDatabase(rawUrl) {
    let url

    try {
        url = new URL(rawUrl)
    } catch {
        throw new Error('Configura TEST_DATABASE_URL antes de ejecutar las pruebas')
    }

    const isTestDatabase = 
        url.protocol === 'mysql:' &&
        ['localhost', '127.0.0.1'].includes(url.hostname) &&
        url.pathname === '/nexodesl_test' &&
        url.username === 'nexodesk_test' &&
        url.password.length > 0 &&
        url.search === '' &&
        url.hash === ''

    if (!isTestDatabase) {
        throw new Error(
            'Base de pruebas rechazada. Usa MySQL local con la base y el usuario nexodesk_test',
        )
    }
}