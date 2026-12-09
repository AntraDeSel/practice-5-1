import './styles.css';
import { applyFilters, filterByAuthor, filterByMinYear } from './task3-filters';
import { createBookFromForm } from './task4-integration';
import { filterByTitle, sortBooks } from './task5-utils';
import { BookCatalog } from './task6-classes';
import { Wishlist } from './task7-wishlist';
import { fetchBooks, saveBook, deleteBook } from './api';
import { initApp } from './loading';
// ============================================================
// ИСХОДНОЕ СОСТОЯНИЕ
// ============================================================
let state = { status: 'loading' };
function publish(next) {
    state = next;
    if (next.status === 'success') {
        catalog = new BookCatalog('main', next.data);
    }
    render();
}
let saveErrorMessage = '';
let catalog = new BookCatalog('main', []);
let wishlist = new Wishlist();
const savedWishlist = localStorage.getItem('wishlist');
if (savedWishlist) {
    wishlist = new Wishlist(JSON.parse(savedWishlist));
}
// ============================================================
// ИСТОЧНИКИ ДАННЫХ (выбор источника — в точке запуска)
// ============================================================
const memorySource = {
    async load() {
        return [
            { id: 'local-1', title: 'Солярис', authors: ['Станислав Лем'] },
        ];
    },
};
const httpSource = { load: fetchBooks };
// ============================================================
// DOM-элементы
// ============================================================
const bookList = document.querySelector('#bookList');
const wishlistContainer = document.querySelector('#wishlistContainer');
const form = document.querySelector('#bookForm');
const filterBtn = document.querySelector('#applyFilters');
const authorInput = document.querySelector('#filterAuthor');
const yearInput = document.querySelector('#filterYear');
const errorMessage = document.querySelector('#errorMessage');
const searchInput = document.querySelector('#searchInput');
const sortBySelect = document.querySelector('#sortBy');
// ============================================================
// ВСПОМОГАТЕЛЬНОЕ: показ временной ошибки
// ============================================================
function showTemporaryError(error) {
    saveErrorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
    if (errorMessage) {
        errorMessage.textContent = saveErrorMessage;
        errorMessage.style.color = 'orange';
    }
}
function clearTemporaryError() {
    saveErrorMessage = '';
    if (errorMessage) {
        errorMessage.textContent = '';
    }
}
// ============================================================
// СОХРАНЕНИЕ ИЗБРАННОГО
// ============================================================
function saveWishlist() {
    localStorage.setItem('wishlist', JSON.stringify(wishlist.getFavoriteIds()));
}
// ============================================================
// СОЗДАНИЕ КАРТОЧКИ
// ============================================================
function createBookCard(book) {
    const card = document.createElement('div');
    card.className = 'book-card';
    const titleEl = document.createElement('h3');
    titleEl.textContent = `${book.title} — ${book.authors.join(', ')}${book.year ? `, ${book.year}` : ''}`;
    card.append(titleEl);
    if (book.rating !== undefined) {
        const ratingEl = document.createElement('p');
        ratingEl.textContent = `Рейтинг: ${book.rating}`;
        card.append(ratingEl);
    }
    // Кнопка «Удалить» — настоящий DELETE-запрос
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Удалить';
    deleteBtn.addEventListener('click', async () => {
        if (state.status !== 'success')
            return;
        try {
            await deleteBook(book.id);
            catalog.removeBook(book.id);
            state = {
                status: 'success',
                data: state.data.filter((b) => b.id !== book.id),
            };
            clearTemporaryError();
            render();
        }
        catch (error) {
            // Список не трогаем — показываем временное сообщение
            showTemporaryError(error);
            render();
        }
    });
    card.append(deleteBtn);
    // Кнопка «Избранное»
    const favBtn = document.createElement('button');
    favBtn.textContent = wishlist.has(book.id) ? '❤️ В избранном' : '🤍 В избранное';
    favBtn.addEventListener('click', () => {
        wishlist.toggle(book.id);
        saveWishlist();
        updateView();
    });
    card.append(favBtn);
    return card;
}
// ============================================================
// ОТРИСОВКА
// ============================================================
function renderBooks(books) {
    bookList.innerHTML = '';
    if (books.length === 0) {
        bookList.textContent = 'Книги не найдены. Попробуйте изменить фильтры.';
        return;
    }
    books.forEach(book => {
        bookList.append(createBookCard(book));
    });
}
function renderWishlist() {
    wishlistContainer.innerHTML = '';
    const favBooks = wishlist.getFavorites(catalog);
    if (favBooks.length === 0) {
        wishlistContainer.textContent = 'Пока ничего не добавлено';
        return;
    }
    favBooks.forEach(book => {
        wishlistContainer.append(createBookCard(book));
    });
}
function updateView() {
    const filters = [];
    if (authorInput.value.trim())
        filters.push(filterByAuthor(authorInput.value.trim()));
    if (yearInput.value)
        filters.push(filterByMinYear(parseInt(yearInput.value, 10)));
    if (searchInput.value.trim())
        filters.push(filterByTitle(searchInput.value.trim()));
    const allBooks = catalog.getBooks();
    const filtered = applyFilters(allBooks, filters);
    const sorted = sortBooks(filtered, sortBySelect.value);
    renderBooks(sorted);
    renderWishlist();
}
function render() {
    bookList.innerHTML = '';
    wishlistContainer.innerHTML = '';
    // Временное сообщение об ошибке сохранения/удаления — не сбрасывает список
    if (saveErrorMessage) {
        const saveErrorDiv = document.createElement('div');
        saveErrorDiv.textContent = saveErrorMessage;
        saveErrorDiv.style.color = 'orange';
        bookList.append(saveErrorDiv);
    }
    switch (state.status) {
        case 'idle':
            bookList.textContent = 'Нажмите для загрузки...';
            break;
        case 'loading':
            bookList.textContent = 'Загрузка данных...';
            break;
        case 'success':
            updateView();
            break;
        case 'error': {
            const errorDiv = document.createElement('div');
            errorDiv.textContent = state.message;
            errorDiv.style.color = 'red';
            const retryBtn = document.createElement('button');
            retryBtn.textContent = 'Повторить попытку';
            // ✅ ВАЖНО: reload, а не initApp напрямую
            retryBtn.addEventListener('click', reload);
            errorDiv.append(retryBtn);
            bookList.append(errorDiv);
            break;
        }
    }
}
// ============================================================
// ОБРАБОТЧИК ФОРМЫ
// ============================================================
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearTemporaryError();
    let newBook;
    try {
        const formData = new FormData(form);
        newBook = createBookFromForm(formData);
    }
    catch (error) {
        showTemporaryError(error);
        return;
    }
    if (state.status !== 'success')
        return;
    try {
        const savedBook = await saveBook(newBook); // сервер присвоил id
        catalog.addBook(savedBook);
        state = { status: 'success', data: [...state.data, savedBook] };
        form.reset();
        render();
    }
    catch (error) {
        showTemporaryError(error); // список не трогаем
        render();
    }
});
// ============================================================
// ФИЛЬТРЫ И СОРТИРОВКА
// ============================================================
filterBtn.addEventListener('click', updateView);
searchInput.addEventListener('input', updateView);
sortBySelect.addEventListener('change', updateView);
// ============================================================
// ТОЧКА ЗАПУСКА (единственное место, где выбирается источник)
// ============================================================
// Для проверки через память:  memorySource
// Для проверки с сервера:     httpSource
// Для проверки Retry:         retrySource (см. задание 5)
const source = httpSource;
const reload = () => initApp(source, publish);
void reload();
