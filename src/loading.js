/**
 * Сценарий загрузки книг.
 * Публикует loading → success (с полученными данными) или loading → error.
 */
export async function initApp(source, publish) {
    // 1. Публикуем loading до начала загрузки
    publish({ status: 'loading' });
    try {
        const books = await source.load();
        publish({ status: 'success', data: books });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
        publish({ status: 'error', message });
    }
}
