const BASE_URL = 'https://webinars.webdev.education-services.ru/sp7-api';

let sellers;
let customers;
let indexesPromise;
let lastResult;
let lastQuery = '';
const inFlight = new Map();

/**
 * Преобразовать записи API в формат строк таблицы
 * @param {Object[]} records - массив записей от сервера
 * @returns {Object[]}
 */
function mapRecords(records) {
    return records.map(item => ({
        id: item.receipt_id,
        date: item.date,
        seller: sellers[item.seller_id],
        customer: customers[item.customer_id],
        total: item.total_amount
    }));
}

/**
 * Инициализация доступа к данным через API
 * @returns {{getIndexes: () => Promise<Object>, getRecords: (query: Object, isUpdated?: boolean) => Promise<Object>}}
 */
export function initData() {
    return {
        /**
         * Получить справочники продавцов и покупателей (с кешированием)
         * @returns {Promise<{sellers: Object, customers: Object}>}
         */
        async getIndexes() {
            if (!sellers || !customers) {
                if (!indexesPromise) {
                    indexesPromise = Promise.all([
                        fetch(`${BASE_URL}/sellers`).then(response => response.json()),
                        fetch(`${BASE_URL}/customers`).then(response => response.json())
                    ]).then(([nextSellers, nextCustomers]) => {
                        sellers = nextSellers;
                        customers = nextCustomers;
                        return {sellers, customers};
                    }).catch(error => {
                        indexesPromise = null;
                        throw error;
                    });
                }
                return indexesPromise;
            }

            return {sellers, customers};
        },

        /**
         * Получить записи с учётом query-параметров (с кешированием)
         * @param {Object} query
         * @param {boolean} isUpdated - принудительно обновить кеш
         * @returns {Promise<{total: number, items: Object[]}>}
         */
        async getRecords(query = {}, isUpdated = false) {
            const params = new URLSearchParams(query);
            const queryString = params.toString();

            if (!isUpdated && queryString === lastQuery && lastResult) {
                return lastResult;
            }

            // Переиспользуем уже выполняющийся запрос с тем же query, чтобы не делать дублирующих вызовов
            if (!isUpdated && inFlight.has(queryString)) {
                return inFlight.get(queryString);
            }

            const request = (async () => {
                const response = await fetch(`${BASE_URL}/records?${queryString}`);
                if (!response.ok) {
                    let details = '';
                    try {
                        const body = await response.json();
                        if (body.details) details = `: ${[body.details].flat().join(', ')}`;
                        else if (body.error) details = `: ${body.error}`;
                    } catch {
                        // Тело ответа может быть не JSON — оставляем только статус
                    }
                    throw new Error(`Failed to fetch records: ${response.status}${details}`);
                }

                const records = await response.json();
                const result = {
                    total: records.total,
                    items: mapRecords(records.items)
                };
                lastResult = result;
                lastQuery = queryString;

                return result;
            })().finally(() => {
                inFlight.delete(queryString);
            });

            inFlight.set(queryString, request);
            return request;
        }
    };
}
