import type { Book } from './task1-types';

/** Состояние асинхронной загрузки. Перенесено из main.ts. */
export type AsyncState<T> =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'success'; data: T }
    | { status: 'error'; message: string };

/** Контракт источника данных. */
export interface BookSource {
    load(): Promise<Book[]>;
}

/**
 * Сценарий загрузки книг.
 * Публикует loading → success (с полученными данными) или loading → error.
 */
export async function initApp(
    source: BookSource,
    publish: (state: AsyncState<Book[]>) => void,
): Promise<void> {
  // 1. Публикуем loading до начала загрузки
    publish({ status: 'loading' });

    try {
        // 2. Дожидаемся загрузки и публикуем success
        const books = await source.load();
        publish({ status: 'success', data: books });
    } catch {
    // 3. При отказе публикуем error со стабильным сообщением (правило 4.1)
        publish({ status: 'error', message: 'Источник недоступен' });
    }
}