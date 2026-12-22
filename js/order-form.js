const OPTION_NAMES = [
    "early_registration", "group_enrollment", "intensive_course",
    "supplementary", "personalized", "excursions", "assessment", "interactive"
];
const AUTO_OPTION_NAMES = [
    "early_registration", "group_enrollment", "intensive_course"
];
const TUTOR_TIME_SLOTS = [];
for (let hour = 9; hour <= 20; hour++) {
    TUTOR_TIME_SLOTS.push(pad2(hour) + ":00");
}

let orderContext = null;
let orderSubmitHandler = null;

function byId(id) {
    return document.getElementById(id);
}

function isCourseMode() {
    return orderContext.mode === "course";
}

function setVisible(element, isVisible) {
    element.classList.toggle("d-none", !isVisible);
    element.disabled = !isVisible;
}

function fillSelect(select, options, placeholder) {
    select.replaceChildren();
    const first = createElement("option", "", placeholder);
    first.value = "";
    select.append(first);
    options.forEach(function (option) {
        const element = createElement("option", "", option.text);
        element.value = option.value;
        select.append(element);
    });
}

function formatTimeRange(startTime, hours) {
    const startMinutes = Number(startTime.slice(0, 2)) * 60
        + Number(startTime.slice(3, 5));
    const endMinutes = (startMinutes + hours * 60) % 1440;
    return startTime + " – " + pad2(Math.floor(endMinutes / 60))
        + ":" + pad2(endMinutes % 60);
}

function getCourseDates(course) {
    const dates = course.start_dates.map(function (value) {
        return value.slice(0, 10);
    });
    return dates.filter(function (value, index) {
        return dates.indexOf(value) === index;
    }).sort();
}

function getCourseTimes(course, date) {
    return course.start_dates.filter(function (value) {
        return value.startsWith(date);
    }).map(function (value) {
        return value.slice(11, 16);
    });
}

function getDateValue() {
    return byId(
        isCourseMode() ? "order-date-select" : "order-date-input"
    ).value;
}

function readOrderValues() {
    const options = {};
    OPTION_NAMES.forEach(function (name) {
        options[name] = byId("option-" + name).checked;
    });
    return {
        date: getDateValue(),
        time: byId("order-time").value,
        persons: Number(byId("order-persons").value) || 0,
        hours: Number(byId("order-hours").value) || 0,
        options: options
    };
}

function computeOrder() {
    const item = orderContext.item;
    const isCourse = isCourseMode();
    const values = readOrderValues();
    const hours = isCourse ? item.total_length * item.week_length
        : values.hours;
    const result = calculateOrderPrice({
        feePerHour: isCourse ? item.course_fee_per_hour : item.price_per_hour,
        hours: hours,
        weeks: isCourse ? item.total_length : 0,
        persons: values.persons,
        date: values.date ? parseLocalDate(values.date) : null,
        time: values.time,
        isIntensive: isCourse && item.week_length >= 5,
        options: values.options
    });
    return { values: values, hours: hours, result: result };
}

function updateOrderSummary() {
    const order = computeOrder();
    AUTO_OPTION_NAMES.forEach(function (name) {
        byId("option-" + name).checked = order.result.auto[name];
    });
    byId("order-total").textContent = order.result.total;
    if (isCourseMode()) {
        const item = orderContext.item;
        let text = item.total_length + " нед.";
        if (order.values.date) {
            const lastDate = addDays(
                parseLocalDate(order.values.date), (item.total_length - 1) * 7
            );
            text += ", последнее занятие " + formatRuDate(lastDate);
        }
        byId("order-duration-text").value = text;
    }
}

function fillTimeOptions() {
    const select = byId("order-time");
    const date = getDateValue();
    if (!date) {
        fillSelect(select, [], "Сначала выберите дату");
        select.disabled = true;
        return;
    }
    let times = TUTOR_TIME_SLOTS;
    if (isCourseMode()) {
        times = getCourseTimes(orderContext.item, date);
    }
    fillSelect(select, times.map(function (time) {
        const text = isCourseMode()
            ? formatTimeRange(time, orderContext.item.week_length) : time;
        return { value: time, text: text };
    }), "Выберите время");
    select.disabled = false;
}

function onOrderFormChange(event) {
    if (event.target.id.startsWith("order-date")) {
        fillTimeOptions();
    }
    updateOrderSummary();
}

function selectValue(select, value, text) {
    const exists = Array.from(select.options).some(function (option) {
        return option.value === value;
    });
    if (!exists) {
        const option = createElement("option", "", text);
        option.value = value;
        select.append(option);
    }
    select.value = value;
}

// Значения заявки могут отсутствовать в списках API, поэтому добавляем их
function fillOrderForm(order) {
    const date = order.date_start.slice(0, 10);
    const time = order.time_start.slice(0, 5);
    if (isCourseMode()) {
        selectValue(
            byId("order-date-select"), date, formatRuDate(parseLocalDate(date))
        );
    } else {
        byId("order-date-input").value = date;
    }
    fillTimeOptions();
    selectValue(byId("order-time"), time, time);
    byId("order-persons").value = order.persons;
    byId("order-hours").value = order.duration;
    OPTION_NAMES.forEach(function (name) {
        byId("option-" + name).checked = Boolean(order[name]);
    });
}

function openOrderForm(context) {
    orderContext = context;
    const isCourse = isCourseMode();
    const item = context.item;
    const order = context.order;
    byId("order-form").reset();

    byId("order-modal-title").textContent = order
        ? "Редактирование заявки" : "Оформление заявки";
    byId("order-submit").textContent = order ? "Сохранить" : "Отправить";

    byId("order-subject-label").textContent = isCourse ? "Курс" : "Репетитор";
    byId("order-subject").value = item.name;
    byId("order-teacher-group").classList.toggle("d-none", !isCourse);
    byId("order-teacher").value = isCourse ? item.teacher : "";

    byId("order-date-label").htmlFor = isCourse
        ? "order-date-select" : "order-date-input";
    byId("order-duration-label").htmlFor = isCourse
        ? "order-duration-text" : "order-hours";
    setVisible(byId("order-date-select"), isCourse);
    setVisible(byId("order-date-input"), !isCourse);
    setVisible(byId("order-duration-text"), isCourse);
    setVisible(byId("order-hours"), !isCourse);
    if (isCourse) {
        fillSelect(byId("order-date-select"), getCourseDates(item).map(
            function (date) {
                return {
                    value: date, text: formatRuDate(parseLocalDate(date))
                };
            }
        ), "Выберите дату");
    } else {
        let minDate = toIsoDate(new Date());
        if (order && order.date_start < minDate) {
            minDate = order.date_start.slice(0, 10);
        }
        byId("order-date-input").min = minDate;
    }

    AUTO_OPTION_NAMES.forEach(function (name) {
        byId("option-" + name).disabled = true;
    });
    // Индивидуальные занятия считаются за неделю курса, у репетитора их нет
    byId("option-personalized").disabled = !isCourse;

    if (order) {
        fillOrderForm(order);
    } else {
        fillTimeOptions();
    }
    updateOrderSummary();
    bootstrap.Modal.getOrCreateInstance(byId("order-modal")).show();
}

function closeOrderForm() {
    bootstrap.Modal.getOrCreateInstance(byId("order-modal")).hide();
}

function setOrderSubmitHandler(handler) {
    orderSubmitHandler = handler;
}

// Данные в формате, который ждёт API (по документации, раздел 4.1)
function collectOrderData() {
    const item = orderContext.item;
    const isCourse = isCourseMode();
    const order = computeOrder();
    const data = {
        tutor_id: isCourse ? 0 : item.id,
        course_id: isCourse ? item.id : 0,
        date_start: order.values.date,
        time_start: order.values.time,
        duration: order.hours,
        persons: order.values.persons,
        price: order.result.total
    };
    OPTION_NAMES.forEach(function (name) {
        data[name] = AUTO_OPTION_NAMES.includes(name)
            ? order.result.auto[name] : order.values.options[name];
    });
    return data;
}

function initOrderForm() {
    const form = byId("order-form");
    form.addEventListener("input", onOrderFormChange);
    form.addEventListener("change", onOrderFormChange);
    byId("order-modal").addEventListener("hidden.bs.modal", function () {
        form.reset();
    });
    form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (orderSubmitHandler) {
            orderSubmitHandler();
        }
    });
}
