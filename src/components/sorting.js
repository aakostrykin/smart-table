import {sortMap} from "../lib/sort.js";

export function initSorting(columns) {
    /**
     * Добавить параметр сортировки в query
     * @param {Object} query
     * @param {Object} state
     * @param {HTMLButtonElement?} action
     * @returns {Object} новый query
     */
    return (query, state, action) => {
        let field = null;
        let order = null;

        if (action && action.name === 'sort') {
            field = action.dataset.field;
            order = sortMap[action.dataset.value];
            action.dataset.value = order;

            // Сбросить сортировки остальных колонок
            columns.filter(column => column !== action).forEach(column => {
                column.dataset.value = 'none';
            });
        } else {
            const active = columns.find(column => column.dataset.value !== 'none');
            if (active) {
                field = active.dataset.field;
                order = active.dataset.value;
            }
        }

        if (field && order !== 'none') {
            return Object.assign({}, query, {sort: `${field}:${order}`});
        }
        return query;
    };
}
