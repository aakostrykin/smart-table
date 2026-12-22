import {getPages} from "../lib/utils.js";

export const initPagination = ({pages, fromRow, toRow, totalRows}, createPage) => {
    const pageTemplate = createPage;
    let pageCount = 1;
    let previousLimit = null;
    let lastTotal = null;

    /**
     * Применить пагинацию к query: limit, page и обработка действий
     * @param {Object} query
     * @param {Object} state
     * @param {HTMLButtonElement?} action
     * @returns {Object} новый query
     */
    function applyPagination(query, state, action) {
        const limit = Number(state.rowsPerPage) || 10;
        let page = Number(state.page) || 1;
        if (previousLimit !== null && previousLimit !== limit) {
            page = 1;
        }
        previousLimit = limit;

        if (action) {
            switch (action.name) {
                case 'first':
                    page = 1;
                    break;
                case 'prev':
                    page = Math.max(1, page - 1);
                    break;
                case 'next':
                    page = Math.min(pageCount, page + 1);
                    break;
                case 'last':
                    page = pageCount;
                    break;
                case 'page':
                    page = Number(action.value) || page;
                    break;
            }
        }

        // Зажимаем страницу до запроса, чтобы не запрашивать несуществующую страницу
        const maxPage = lastTotal === null ? pageCount : Math.max(1, Math.ceil(lastTotal / limit));
        page = Math.max(1, Math.min(maxPage, page));

        return Object.assign({}, query, {limit, page});
    }

    /**
     * Обновить отображение пагинации
     * @param {number} total - общее количество записей
     * @param {{page: number, limit: number}} query
     */
    function updatePagination(total, {page, limit}) {
        lastTotal = total;
        pageCount = Math.max(1, Math.ceil(total / limit));
        const currentPage = Math.max(1, Math.min(pageCount, Number(page) || 1));

        const visiblePages = getPages(currentPage, pageCount, 5);
        const nextPages = visiblePages.map(number => {
            const el = pageTemplate(number);
            el.classList.toggle('active', number === currentPage);
            const input = el.querySelector('input');
            if (input) {
                input.checked = number === currentPage;
                input.value = number;
            }
            const span = el.querySelector('span');
            if (span) span.textContent = number;
            el.setAttribute('aria-label', `Goto page ${number}`);
            return el;
        });
        pages.replaceChildren(...nextPages);

        const from = total === 0 ? 0 : (currentPage - 1) * limit + 1;
        const to = Math.min(total, currentPage * limit);
        fromRow.textContent = from;
        toRow.textContent = to;
        totalRows.textContent = total;

        // Синхронизиваем выбранную страницу в форме с фактически отображаемой
        const checkedRadio = pages.querySelector('input[name="page"]:checked');
        if (checkedRadio) {
            checkedRadio.checked = Number(checkedRadio.value) === currentPage;
        } else {
            const currentRadio = pages.querySelector(`input[name="page"][value="${currentPage}"]`);
            if (currentRadio) currentRadio.checked = true;
        }
    }

    return {updatePagination, applyPagination};
}
