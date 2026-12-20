// textContent вместо innerHTML: текст из API не выполняется как HTML
function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) {
        element.className = className;
    }
    if (text !== undefined) {
        element.textContent = text;
    }
    return element;
}

function initTooltips(container) {
    const selector = '[data-bs-toggle="tooltip"]';
    container.querySelectorAll(selector).forEach(function (element) {
        new bootstrap.Tooltip(element);
    });
}
