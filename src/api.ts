// src/api.ts
import type { Book } from './task1-types';

const API_URL = 'https://6b03c1679e7cafb37dbf7ed7.mockapi.io/api/books';

// DTO — «транспортный» формат: что реально отдаёт сервер.
interface BookDTO {
  id: string;
  title: string;
  author: string;
  year: number;
  rating: number;
  createdAt?: string;
}

// Маппинг: сервер -> приложение
function mapFromServer(dto: BookDTO): Book {
  return {
    id: dto.id,
    title: dto.title,
    authors: dto.author ? [dto.author] : [],
    year: dto.year,
    rating: dto.rating,
  };
}

// Маппинг: приложение -> сервер
function mapToServer(book: Book): BookDTO {
  return {
    id: book.id,
    title: book.title,
    author: book.authors[0] ?? '',
    year: book.year,
    rating: book.rating,
  };
}

/**
 * Проверяет и преобразует сырой ответ сервера в список доменных книг.
 * При первом нарушении выбрасывает Error с путём к данным (например, «books[1].author»).
 */
export function parseBookList(raw: unknown): Book[] {
  // 1. Корень должен быть массивом
  if (!Array.isArray(raw)) {
    throw new Error('books: ожидается массив');
  }

  const books: Book[] = [];

  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    const path = `books[${i}]`;

    // 2. Каждый элемент — объект
    if (item === null || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`${path}: ожидается объект`);
    }

    const record = item as Record<string, unknown>;

    // 3. Проверка строковых полей id, title, author
    if (typeof record.id !== 'string') {
      throw new Error(`${path}.id: ожидается строка`);
    }
    if (typeof record.title !== 'string') {
      throw new Error(`${path}.title: ожидается строка`);
    }
    if (typeof record.author !== 'string') {
      throw new Error(`${path}.author: ожидается строка`);
    }

    // 4. Проверка числовых полей year и rating
    //    (в BookDTO они обязательны и имеют тип number)
    if (typeof record.year !== 'number' || Number.isNaN(record.year)) {
      throw new Error(`${path}.year: ожидается число`);
    }
    if (typeof record.rating !== 'number' || Number.isNaN(record.rating)) {
      throw new Error(`${path}.rating: ожидается число`);
    }

    // 5. Все проверки пройдены — безопасно приводим к BookDTO и маппим
    books.push(mapFromServer(record as BookDTO));
  }

  return books;
}

// Загрузка книг: настоящий GET-запрос к серверу
export async function fetchBooks(): Promise<Book[]> {
  const response = await fetch(API_URL);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const raw: unknown = await response.json();
  return parseBookList(raw);
}

// Создание книги: POST-запрос одной записи
export async function saveBook(book: Book): Promise<Book> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mapToServer(book)),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const dto: BookDTO = await response.json();
  return mapFromServer(dto);
}

// Удаление книги: DELETE-запрос по адресу записи
export async function deleteBook(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
}