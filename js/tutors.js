let allTutors = [];
let filteredTutors = [];
let selectedTutor = null;

function getSelectedTutor() {
    return selectedTutor;
}

function createTutorRow(tutor) {
    const row = createElement("tr");
    if (selectedTutor && selectedTutor.id === tutor.id) {
        row.className = "table-warning";
    }

    const photoCell = createElement("td");
    const photo = createElement("img", "tutor-photo rounded-circle");
    photo.src = "img/tutor-placeholder.svg";
    photo.alt = "Фото профиля";
    photoCell.append(photo);

    const nameCell = createElement("td");
    nameCell.append(createElement("div", "fw-semibold", tutor.name));
    nameCell.append(createElement(
        "div", "small text-muted",
        "Преподаёт: " + tutor.languages_offered.join(", ")
    ));

    const button = createElement(
        "button", "btn btn-sm btn-outline-primary", "Выбрать"
    );
    button.type = "button";
    button.dataset.tutorId = tutor.id;
    const buttonCell = createElement("td");
    buttonCell.append(button);

    row.append(
        photoCell,
        nameCell,
        createElement("td", "", getLevelLabel(tutor.language_level)),
        createElement("td", "", tutor.languages_spoken.join(", ")),
        createElement("td", "", tutor.work_experience),
        createElement("td", "", tutor.price_per_hour),
        buttonCell
    );
    return row;
}

function renderTutors() {
    const body = document.getElementById("tutors-body");
    body.replaceChildren();
    if (filteredTutors.length === 0) {
        const row = createElement("tr");
        const cell = createElement(
            "td", "text-muted", "Репетиторы не найдены. Измените фильтры."
        );
        cell.colSpan = 7;
        row.append(cell);
        body.append(row);
        return;
    }
    filteredTutors.forEach(function (tutor) {
        body.append(createTutorRow(tutor));
    });
}

function applyTutorFilters() {
    const language = document.getElementById("tutor-search-language").value;
    const level = document.getElementById("tutor-search-level").value;
    const minExperience = Number(
        document.getElementById("tutor-search-experience").value
    ) || 0;
    filteredTutors = allTutors.filter(function (tutor) {
        const matchesLanguage = !language
            || tutor.languages_offered.includes(language);
        const matchesLevel = !level
            || String(tutor.language_level).toLowerCase() === level;
        return matchesLanguage && matchesLevel
            && tutor.work_experience >= minExperience;
    });
    renderTutors();
}

function fillLanguageFilter() {
    const select = document.getElementById("tutor-search-language");
    const languages = [];
    allTutors.forEach(function (tutor) {
        tutor.languages_offered.forEach(function (language) {
            if (!languages.includes(language)) {
                languages.push(language);
            }
        });
    });
    languages.sort().forEach(function (language) {
        const option = createElement("option", "", language);
        option.value = language;
        select.append(option);
    });
}

// У курса в API нет поля «язык», поэтому ищем язык в названии курса
function selectLanguageForCourse(course) {
    const select = document.getElementById("tutor-search-language");
    const name = course.name.toLowerCase();
    const option = Array.from(select.options).find(function (item) {
        return item.value && name.includes(item.value.toLowerCase());
    });
    if (option) {
        select.value = option.value;
        applyTutorFilters();
    }
}

function selectTutor(tutorId) {
    const tutor = allTutors.find(function (item) {
        return item.id === tutorId;
    });
    if (!tutor) {
        return;
    }
    selectedTutor = tutor;
    renderTutors();
    document.dispatchEvent(
        new CustomEvent("tutor:selected", { detail: tutor })
    );
    showNotification("Выбран репетитор: " + tutor.name, "info");
}

async function loadTutors() {
    try {
        allTutors = await getTutors();
        fillLanguageFilter();
        applyTutorFilters();
    } catch (error) {
        showNotification(
            "Не удалось загрузить репетиторов: " + error.message, "danger"
        );
    }
}

function initTutors() {
    const form = document.getElementById("tutor-search-form");
    form.addEventListener("submit", function (event) {
        event.preventDefault();
    });
    form.addEventListener("input", applyTutorFilters);

    document.getElementById("tutors-body").addEventListener(
        "click",
        function (event) {
            const button = event.target.closest("button[data-tutor-id]");
            if (button) {
                selectTutor(Number(button.dataset.tutorId));
            }
        }
    );

    document.addEventListener("course:selected", function (event) {
        selectLanguageForCourse(event.detail);
    });

    loadTutors();
}
