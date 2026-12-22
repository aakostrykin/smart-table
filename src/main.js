import './fonts/ys-display/fonts.css'
import './style.css'

import {initData} from "./data.js";
import {processFormData} from "./lib/utils.js";

import {initTable} from "./components/table.js";
import {initPagination} from "./components/pagination.js";
import {initFiltering} from "./components/filtering.js";
import {initSearching} from "./components/searching.js";
import {initSorting} from "./components/sorting.js";


// Исходные данные используемые в render()
const api = initData();

// Действия переключения страниц, при которых текущую страницу сбрасывать не нужно
const PAGINATION_ACTIONS = new Set(['first', 'prev', 'next', 'last', 'page']);

/**
 * Сбор и обработка полей из таблицы
 * @returns {Object}
 */
function collectState() {
    return processFormData(new FormData(sampleTable.container));
}

/**
 * Сбросить номер страницы в форме и в выбранной радиокнопке
 */
function resetPage() {
    const radio = sampleTable.container.querySelector('input[name="page"]:checked');
    if (radio) radio.checked = false;

    const firstRadio = sampleTable.pagination.elements.pages.querySelector('input[name="page"][value="1"]');
    if (firstRadio) firstRadio.checked = true;
}

/**
 * Показать сообщение об ошибке запроса
 * @param {Error} error
 */
function showError(error) {
    console.error(error);

    let errorBox = document.querySelector('.table-error');
    if (!errorBox) {
        errorBox = document.createElement('div');
        errorBox.className = 'table-error';
        errorBox.setAttribute('role', 'alert');
        sampleTable.container.insertBefore(errorBox, sampleTable.pagination.container);
    }
    errorBox.textContent = `Не удалось загрузить данные: ${error.message}`;
}

function clearError() {
    document.querySelector('.table-error')?.remove();
}

/**
 * Перерисовка состояния таблицы при любых изменениях
 * @param {HTMLButtonElement|HTMLFormElement|undefined} action
 */
async function render(action) {
    const state = collectState();

    // Любое изменение фильтров, поиска или сортировки начинает с первой страницы
    let resetToFirstPage = false;
    if (action && !(action.name && PAGINATION_ACTIONS.has(action.name))) {
        state.page = 1;
        resetPage();
        resetToFirstPage = true;
    }

    let query = {};
    query = applyFiltering(query, state, action);
    query = applySearching(query, state, action);
    query = applySorting(query, state, action);
    query = applyPagination(query, state, resetToFirstPage ? {name: 'first'} : action);

    try {
        const {total, items} = await api.getRecords(query);

        // Если страница вышла за пределы нового числа страниц — повторяем запрос с зажатой страницей
        const maxPage = Math.max(1, Math.ceil(total / query.limit));
        if (query.page > maxPage) {
            query.page = maxPage;
            const result = await api.getRecords(query);
            updatePagination(result.total, query);
            sampleTable.render(result.items);
        } else {
            updatePagination(total, query);
            sampleTable.render(items);
        }
        clearError();
    } catch (error) {
        showError(error);
    }
}

const sampleTable = initTable({
    tableTemplate: 'table',
    rowTemplate: 'row',
    before: ['search', 'header', 'filter'],
    after: ['pagination']
}, render);

const {applyPagination, updatePagination} = initPagination(sampleTable.pagination.elements, number => {
    const label = document.createElement('label');
    label.className = 'pagination-button';
    label.innerHTML = `<input type="radio" name="page" value="${number}"><span>${number}</span>`;
    return label;
});

const {applyFiltering, updateIndexes} = initFiltering(sampleTable.filter.elements);
const applySearching = initSearching('search');
const applySorting = initSorting([
    sampleTable.header.elements.sortByDate,
    sampleTable.header.elements.sortByTotal
]);


const appRoot = document.querySelector('#app');
appRoot.appendChild(sampleTable.container);

init().then(render).catch(error => showError(error));

async function init() {
    const indexes = await api.getIndexes();
    updateIndexes(sampleTable.filter.elements, {searchBySeller: indexes.sellers});
}
