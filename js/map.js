const MAP_CENTER = [55.7558, 37.6173];
const CATEGORY_PRESETS = {
    education: "islands#blueDotIcon",
    community: "islands#orangeDotIcon",
    library: "islands#greenDotIcon",
    private: "islands#violetDotIcon",
    cafe: "islands#redDotIcon"
};

let resourcesMap = null;
const resourcePlacemarks = {};

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function getResourceLines(resource) {
    const lines = [
        ["Адрес", resource.address],
        ["Часы работы", resource.hours],
        ["Контакты", resource.contacts],
        ["Описание", resource.description]
    ];
    return lines.filter(function (line) {
        return line[1];
    });
}

function highlightCard(resourceId) {
    document.querySelectorAll(".resource-card").forEach(function (card) {
        const isActive = card.dataset.resourceId === String(resourceId);
        card.classList.toggle("border-warning", isActive);
        card.classList.toggle("border-2", isActive);
    });
    const active = document.querySelector(".resource-card.border-warning");
    if (active) {
        active.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
}

function createPlacemark(resource) {
    const body = getResourceLines(resource).map(function (line) {
        return "<b>" + line[0] + ":</b> " + escapeHtml(line[1]);
    }).join("<br>");
    const placemark = new ymaps.Placemark(resource.coords, {
        balloonContentHeader: escapeHtml(resource.name),
        balloonContentBody: body,
        hintContent: escapeHtml(resource.name)
    }, {
        preset: CATEGORY_PRESETS[resource.category]
    });
    placemark.events.add("click", function () {
        highlightCard(resource.id);
    });
    return placemark;
}

function renderMapMarks(resources) {
    if (!resourcesMap) {
        return;
    }
    resourcesMap.geoObjects.removeAll();
    Object.keys(resourcePlacemarks).forEach(function (id) {
        delete resourcePlacemarks[id];
    });
    resources.forEach(function (resource) {
        const placemark = createPlacemark(resource);
        resourcePlacemarks[resource.id] = placemark;
        resourcesMap.geoObjects.add(placemark);
    });
}

function createResourceCard(resource) {
    const card = createElement("div", "card resource-card mb-2");
    card.dataset.resourceId = resource.id;
    const body = createElement("div", "card-body p-3");
    body.append(createElement("h3", "h6 mb-1", resource.name));
    body.append(createElement(
        "div", "small text-muted mb-2", RESOURCE_CATEGORIES[resource.category]
    ));
    getResourceLines(resource).forEach(function (line) {
        body.append(createElement("div", "small", line[0] + ": " + line[1]));
    });
    card.append(body);
    return card;
}

function renderResourceCards(resources) {
    const list = document.getElementById("resources-list");
    list.replaceChildren();
    if (resources.length === 0) {
        list.append(createElement(
            "p", "text-muted", "Ничего не найдено. Измените условия поиска."
        ));
    }
    resources.forEach(function (resource) {
        list.append(createResourceCard(resource));
    });
}

// Пустой поиск и ни одной отмеченной категории не ограничивают выдачу
function getVisibleResources() {
    const query = document.getElementById("resource-search")
        .value.trim().toLowerCase();
    const categories = Array.from(document.querySelectorAll(
        'input[name="resource-category"]:checked'
    )).map(function (input) {
        return input.value;
    });
    return RESOURCES.filter(function (resource) {
        const matchesCategory = categories.length === 0
            || categories.includes(resource.category);
        const text = [
            resource.name,
            resource.description,
            RESOURCE_CATEGORIES[resource.category],
            resource.keywords.join(" ")
        ].join(" ").toLowerCase();
        return matchesCategory && text.includes(query);
    });
}

function fitMapToMarks() {
    if (!resourcesMap || resourcesMap.geoObjects.getLength() === 0) {
        return;
    }
    resourcesMap.setBounds(resourcesMap.geoObjects.getBounds(), {
        checkZoomRange: true,
        zoomMargin: 40
    });
}

function refreshResources() {
    const resources = getVisibleResources();
    renderResourceCards(resources);
    renderMapMarks(resources);
    fitMapToMarks();
}

function focusResource(resourceId) {
    const placemark = resourcePlacemarks[resourceId];
    if (!resourcesMap || !placemark) {
        return;
    }
    highlightCard(resourceId);
    resourcesMap.setCenter(placemark.geometry.getCoordinates(), 15, {
        duration: 300
    });
    placemark.balloon.open();
}

function showMapMessage(text) {
    document.getElementById("map").append(
        createElement("div", "alert alert-warning m-3", text)
    );
}

function initMap() {
    const form = document.getElementById("resource-search-form");
    form.addEventListener("submit", function (event) {
        event.preventDefault();
        refreshResources();
    });
    form.addEventListener("input", refreshResources);
    document.getElementById("resources-list").addEventListener(
        "click",
        function (event) {
            const card = event.target.closest("[data-resource-id]");
            if (card) {
                focusResource(card.dataset.resourceId);
            }
        }
    );
    refreshResources();
    if (typeof ymaps === "undefined") {
        showMapMessage(
            "Не удалось загрузить Яндекс.Карты. Проверьте ключ и интернет."
        );
        return;
    }
    ymaps.ready(function () {
        resourcesMap = new ymaps.Map("map", {
            center: MAP_CENTER,
            zoom: 11,
            controls: [
                "zoomControl", "fullscreenControl", "geolocationControl",
                "trafficControl", "typeSelector", "searchControl"
            ]
        });
        refreshResources();
    }, function () {
        showMapMessage("Не удалось загрузить Яндекс.Карты.");
    });
}
