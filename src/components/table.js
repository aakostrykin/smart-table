import {cloneTemplate} from "../lib/utils.js";

/**
 * Инициализирует таблицу и вызывает коллбэк при любых изменениях и нажатиях на кнопки
 *
 * @param {Object} settings
 * @param {(action: HTMLButtonElement | undefined) => void} onAction
 * @returns {{container: Node, elements: *, render: render}}
 */
export function initTable(settings, onAction) {
    const {tableTemplate, rowTemplate, before, after} = settings;
    const root = cloneTemplate(tableTemplate);

    // Вспомогательные шаблоны до и после таблицы
    const parts = [...before, ...after].map(name => ({name, ...cloneTemplate(name)}));
    const beforeParts = parts.slice(0, before.length);
    const afterParts = parts.slice(before.length);

    // Обработка событий: любые изменения и нажатия в форме таблицы
    root.container.addEventListener('input', () => onAction());
    root.container.addEventListener('change', () => onAction());
    root.container.addEventListener('submit', event => {
        event.preventDefault();
        onAction(event.submitter);
    });
    root.container.addEventListener('reset', event => {
        // Даём браузеру очистить поля до обработки события
        requestAnimationFrame(() => onAction(event.target));
    });

    const render = data => {
        const nextRows = data.map(item => {
            const row = cloneTemplate(rowTemplate);
            Object.entries(row.elements).forEach(([name, el]) => {
                el.textContent = item[name] ?? '';
            });
            return row.container;
        });
        root.elements.rows.replaceChildren(...nextRows);
    }

    root.container.prepend(...beforeParts.map(part => part.container));
    root.container.append(...afterParts.map(part => part.container));

    const result = {...root, render};
    parts.forEach(({name, elements}) => {
        result[name] = {elements};
    });

    return result;
}
