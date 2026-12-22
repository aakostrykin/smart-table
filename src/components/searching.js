export function initSearching(searchField) {
    /**
     * Добавить поисковый запрос в query
     * @param {Object} query
     * @param {Object} state
     * @param {HTMLButtonElement?} action
     * @returns {Object} новый query
     */
    return (query, state, action) => {
        const value = state[searchField];
        if (value) {
            query.search = value;
        }
        return query;
    };
}
