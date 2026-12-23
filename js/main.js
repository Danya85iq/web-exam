function bindOrderButton(buttonId, eventName, getItem, mode) {
    const button = document.getElementById(buttonId);
    document.addEventListener(eventName, function () {
        button.disabled = false;
    });
    button.addEventListener("click", function () {
        openOrderForm({ mode: mode, item: getItem() });
    });
}

document.addEventListener("DOMContentLoaded", function () {
    initCourses();
    initTutors();
    initOrderForm();
    initOrderSubmit();
    initMap();
    bindOrderButton(
        "course-order-button", "course:selected", getSelectedCourse, "course"
    );
    bindOrderButton(
        "tutor-order-button", "tutor:selected", getSelectedTutor, "tutor"
    );
});
