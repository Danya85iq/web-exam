let orders = [];
let courses = [];
let tutors = [];
let currentOrderPage = 1;

function findById(items, id) {
    return items.find(function (item) {
        return item.id === id;
    });
}

function getOrderTitle(order) {
    if (order.course_id) {
        const course = findById(courses, order.course_id);
        return course ? course.name : "Курс №" + order.course_id;
    }
    const tutor = findById(tutors, order.tutor_id);
    return "Занятия с репетитором: "
        + (tutor ? tutor.name : "№" + order.tutor_id);
}

function formatOrderDate(order) {
    return formatRuDate(parseLocalDate(order.date_start.slice(0, 10)))
        + ", " + order.time_start.slice(0, 5);
}

function createActionButton(label, className, action, orderId) {
    const button = createElement("button", "btn btn-sm " + className, label);
    button.type = "button";
    button.dataset.action = action;
    button.dataset.orderId = orderId;
    return button;
}

function createOrderRow(order, number) {
    const row = createElement("tr");
    const numberCell = createElement("th", "", number);
    numberCell.scope = "row";
    const actions = createElement("td");
    const group = createElement("div", "d-flex flex-wrap gap-2");
    group.append(
        createActionButton("Подробнее", "btn-info", "details", order.id),
        createActionButton("Изменить", "btn-warning", "edit", order.id),
        createActionButton("Удалить", "btn-danger", "delete", order.id)
    );
    actions.append(group);
    row.append(
        numberCell,
        createElement("td", "", getOrderTitle(order)),
        createElement("td", "", formatOrderDate(order)),
        createElement("td", "", order.price + " руб."),
        actions
    );
    return row;
}

function renderOrders() {
    const body = document.getElementById("orders-body");
    body.replaceChildren();
    if (orders.length === 0) {
        const row = createElement("tr");
        const cell = createElement(
            "td", "text-muted",
            "У вас пока нет заявок. Оформить заявку можно на главной странице."
        );
        cell.colSpan = 5;
        row.append(cell);
        body.append(row);
    }
    const offset = (currentOrderPage - 1) * PAGE_SIZE;
    getPageItems(orders, currentOrderPage).forEach(function (order, index) {
        body.append(createOrderRow(order, offset + index + 1));
    });
    renderPagination(
        document.getElementById("orders-pagination"),
        orders.length,
        currentOrderPage
    );
}

async function loadAccountData() {
    try {
        const results = await Promise.all(
            [getOrders(), getCourses(), getTutors()]
        );
        orders = results[0];
        courses = results[1];
        tutors = results[2];
        renderOrders();
    } catch (error) {
        showNotification(
            "Не удалось загрузить заявки: " + error.message, "danger"
        );
    }
}

function initAccount() {
    document.getElementById("orders-pagination").addEventListener(
        "click",
        function (event) {
            const button = event.target.closest("button[data-page]");
            if (button) {
                currentOrderPage = Number(button.dataset.page);
                renderOrders();
            }
        }
    );
    loadAccountData();
}

document.addEventListener("DOMContentLoaded", initAccount);
