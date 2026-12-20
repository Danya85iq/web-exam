function getPageItems(items, page) {
    const start = (page - 1) * PAGE_SIZE;
    return items.slice(start, start + PAGE_SIZE);
}

function createPageItem(label, page, isDisabled, isActive) {
    let className = "page-item";
    if (isDisabled) {
        className += " disabled";
    }
    if (isActive) {
        className += " active";
    }
    const item = createElement("li", className);
    const button = createElement("button", "page-link", label);
    button.type = "button";
    button.dataset.page = page;
    item.append(button);
    return item;
}

function renderPagination(container, totalItems, currentPage) {
    container.replaceChildren();
    const totalPages = Math.ceil(totalItems / PAGE_SIZE);
    if (totalPages <= 1) {
        return;
    }
    container.append(
        createPageItem("Назад", currentPage - 1, currentPage === 1, false)
    );
    for (let page = 1; page <= totalPages; page++) {
        container.append(
            createPageItem(page, page, false, page === currentPage)
        );
    }
    container.append(
        createPageItem(
            "Вперёд", currentPage + 1, currentPage === totalPages, false
        )
    );
}
