export function initFiltering(elements) {
    /**
     * Заполнить выпадающие списки опций из справочников
     * @param {Object} namedElements - именованные элементы формы
     * @param {Object} indexes - справочники (sellers, customers)
     */
    function updateIndexes(namedElements, indexes) {
        Object.entries(indexes).forEach(([name, index]) => {
            const element = namedElements[name];
            if (!element || element.tagName !== 'SELECT') return;

            const options = Object.values(index).map(value => {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = value;
                return option;
            });
            element.replaceChildren(new Option('—', ''), ...options);
        });
    }

    /**
     * Добавить в query фильтры из непустых полей формы
     * @param {Object} query
     * @param {Object} state
     * @param {HTMLButtonElement?} action
     * @returns {Object} новый query
     */
    function applyFiltering(query, state, action) {
        // Обработка очистки поля: data-field содержит name поля, а ключelements — data-name
        if (action && action.name === 'clear') {
            const field = action.dataset.field;
            const element = Object.values(elements).find(el => el.name === field);
            if (element) {
                element.value = '';
                state[field] = '';
            }
        }

        Object.values(elements).forEach(element => {
            const value = element.value;
            if (!element.name || !value) return;
            query[`filter[${element.name}]`] = value;
        });

        return query;
    }

    return {updateIndexes, applyFiltering};
}
