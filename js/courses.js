const LEVEL_LABELS = {
    beginner: "Начальный",
    intermediate: "Средний",
    advanced: "Продвинутый"
};

let allCourses = [];
let filteredCourses = [];
let currentCoursePage = 1;
let selectedCourse = null;

function getLevelLabel(level) {
    return LEVEL_LABELS[String(level).toLowerCase()] || level;
}

function getSelectedCourse() {
    return selectedCourse;
}

function createCourseItem(course) {
    const item = createElement(
        "li", "list-group-item d-flex align-items-center gap-3"
    );
    if (selectedCourse && selectedCourse.id === course.id) {
        item.classList.add("list-group-item-primary");
    }

    const info = createElement("div", "course-info flex-grow-1");
    info.append(createElement("div", "fw-semibold", course.name));
    const description = createElement(
        "div", "small text-muted text-truncate", course.description
    );
    // Длинное описание сокращается, полный текст виден во всплывающей подсказке
    description.dataset.bsToggle = "tooltip";
    description.dataset.bsTitle = course.description;
    info.append(description);
    const details = course.teacher + ": " + course.total_length + " нед., "
        + course.week_length + " ч/нед., "
        + course.course_fee_per_hour + " руб./час";
    info.append(createElement("div", "small", details));

    const level = createElement(
        "span", "badge text-bg-secondary", getLevelLabel(course.level)
    );
    const button = createElement(
        "button", "btn btn-sm btn-outline-primary", "Выбрать"
    );
    button.type = "button";
    button.dataset.courseId = course.id;

    item.append(info, level, button);
    return item;
}

function renderCourses() {
    const list = document.getElementById("courses-list");
    const pagination = document.getElementById("courses-pagination");
    list.replaceChildren();
    if (filteredCourses.length === 0) {
        list.append(createElement(
            "li", "list-group-item text-muted",
            "Курсы не найдены. Измените условия поиска."
        ));
    }
    getPageItems(filteredCourses, currentCoursePage).forEach(
        function (course) {
            list.append(createCourseItem(course));
        }
    );
    initTooltips(list);
    renderPagination(pagination, filteredCourses.length, currentCoursePage);
}

// Пустые поля поиска не влияют на результат
function applyCourseFilters() {
    const query = document.getElementById("course-search-name")
        .value.trim().toLowerCase();
    const level = document.getElementById("course-search-level").value;
    filteredCourses = allCourses.filter(function (course) {
        const matchesName = course.name.toLowerCase().includes(query);
        const matchesLevel = !level
            || String(course.level).toLowerCase() === level;
        return matchesName && matchesLevel;
    });
    currentCoursePage = 1;
    renderCourses();
}

function selectCourse(courseId) {
    const course = allCourses.find(function (item) {
        return item.id === courseId;
    });
    if (!course) {
        return;
    }
    selectedCourse = course;
    renderCourses();
    // Другие части страницы (репетиторы, заявка) подписываются на это событие
    document.dispatchEvent(
        new CustomEvent("course:selected", { detail: course })
    );
    showNotification("Выбран курс: " + course.name, "info");
}

async function loadCourses() {
    try {
        allCourses = await getCourses();
        applyCourseFilters();
    } catch (error) {
        showNotification(
            "Не удалось загрузить курсы: " + error.message, "danger"
        );
    }
}

function initCourses() {
    const form = document.getElementById("course-search-form");
    form.addEventListener("submit", function (event) {
        event.preventDefault();
        applyCourseFilters();
    });
    form.addEventListener("input", applyCourseFilters);

    document.getElementById("courses-list").addEventListener(
        "click",
        function (event) {
            const button = event.target.closest("button[data-course-id]");
            if (button) {
                selectCourse(Number(button.dataset.courseId));
            }
        }
    );

    document.getElementById("courses-pagination").addEventListener(
        "click",
        function (event) {
            const button = event.target.closest("button[data-page]");
            if (button) {
                currentCoursePage = Number(button.dataset.page);
                renderCourses();
            }
        }
    );

    loadCourses();
}
