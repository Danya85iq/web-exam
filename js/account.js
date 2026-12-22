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

const OPTION_LABELS = {
    early_registration: "Ранняя регистрация: скидка 10%",
    group_enrollment: "Групповая запись: скидка 15%",
    intensive_course: "Интенсивный курс: надбавка 20%",
    supplementary: "Дополнительные материалы: 2000 руб. за студента",
    personalized: "Индивидуальные занятия: 1500 руб. за неделю",
    excursions: "Культурные экскурсии: надбавка 25%",
    assessment: "Оценка уровня владения языком: 300 руб.",
    interactive: "Интерактивная онлайн-платформа: надбавка 50%"
};

let orderToDelete = null;
let orderToEdit = null;

function getModal(id) {
    return bootstrap.Modal.getOrCreateInstance(document.getElementById(id));
}

function getOrderDescription(order) {
    if (order.course_id) {
        const course = findById(courses, order.course_id);
        return course ? course.description : "—";
    }
    const tutor = findById(tutors, order.tutor_id);
    if (!tutor) {
        return "—";
    }
    return "Преподаёт: " + tutor.languages_offered.join(", ")
        + ". Уровень: " + tutor.language_level + ".";
}

function addDetail(list, term, value) {
    list.append(
        createElement("dt", "col-sm-5", term),
        createElement("dd", "col-sm-7", value)
    );
}

function showOrderDetails(order) {
    const body = document.getElementById("details-body");
    body.replaceChildren();
    const list = createElement("dl", "row mb-0");
    addDetail(list, "Название", getOrderTitle(order));
    addDetail(list, "Описание", getOrderDescription(order));
    addDetail(list, "Дата и время", formatOrderDate(order));
    addDetail(list, "Продолжительность", order.duration + " ч.");
    addDetail(list, "Количество студентов", order.persons);
    body.append(list);

    body.append(createElement("h3", "h6 mt-3", "Скидки и надбавки"));
    const appliedNames = Object.keys(OPTION_LABELS).filter(function (name) {
        return order[name];
    });
    const optionsList = createElement("ul", "mb-3");
    if (appliedNames.length === 0) {
        optionsList.append(
            createElement("li", "list-unstyled text-muted", "Не применялись")
        );
    }
    appliedNames.forEach(function (name) {
        optionsList.append(createElement("li", "", OPTION_LABELS[name]));
    });
    body.append(optionsList);
    body.append(createElement(
        "p", "fs-5 fw-semibold mb-0",
        "Итоговая стоимость: " + order.price + " руб."
    ));
    getModal("details-modal").show();
}

function askDeleteOrder(order) {
    orderToDelete = order;
    getModal("delete-modal").show();
}

async function confirmDelete() {
    const button = document.getElementById("delete-confirm");
    const orderId = orderToDelete.id;
    button.disabled = true;
    try {
        await deleteOrder(orderId);
        orders = orders.filter(function (order) {
            return order.id !== orderId;
        });
        const totalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));
        currentOrderPage = Math.min(currentOrderPage, totalPages);
        renderOrders();
        showNotification("Заявка удалена", "success");
    } catch (error) {
        showNotification(
            "Не удалось удалить заявку: " + error.message, "danger"
        );
    } finally {
        button.disabled = false;
        getModal("delete-modal").hide();
    }
}

function openEditForm(order) {
    const isCourse = Boolean(order.course_id);
    const item = isCourse
        ? findById(courses, order.course_id)
        : findById(tutors, order.tutor_id);
    if (!item) {
        showNotification(
            "Не найдены данные курса или репетитора для этой заявки", "danger"
        );
        return;
    }
    orderToEdit = order;
    openOrderForm({
        mode: isCourse ? "course" : "tutor",
        item: item,
        order: order
    });
}

// Курс или репетитор у заявки не меняются, поэтому их id в PUT не передаём
async function saveOrder() {
    const button = document.getElementById("order-submit");
    const data = collectOrderData();
    delete data.course_id;
    delete data.tutor_id;
    button.disabled = true;
    try {
        const saved = await updateOrder(orderToEdit.id, data);
        Object.assign(orderToEdit, data, saved);
        renderOrders();
        closeOrderForm();
        showNotification("Заявка успешно изменена", "success");
    } catch (error) {
        showNotification(
            "Не удалось изменить заявку: " + error.message, "danger"
        );
    } finally {
        button.disabled = false;
    }
}

function handleOrderAction(action, order) {
    if (action === "details") {
        showOrderDetails(order);
    } else if (action === "edit") {
        openEditForm(order);
    } else if (action === "delete") {
        askDeleteOrder(order);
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
    document.getElementById("orders-body").addEventListener(
        "click",
        function (event) {
            const button = event.target.closest("button[data-action]");
            const order = button
                && findById(orders, Number(button.dataset.orderId));
            if (order) {
                handleOrderAction(button.dataset.action, order);
            }
        }
    );
    initOrderForm();
    setOrderSubmitHandler(saveOrder);
    document.getElementById("delete-confirm")
        .addEventListener("click", confirmDelete);
    loadAccountData();
}

document.addEventListener("DOMContentLoaded", initAccount);
