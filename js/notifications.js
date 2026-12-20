const NOTIFICATION_LIFETIME_MS = 5000;

function showNotification(message, type) {
    const area = document.getElementById("notifications");
    const className = "alert alert-" + type + " mb-2";
    const notification = createElement("div", className, message);
    notification.setAttribute("role", "alert");
    area.append(notification);
    setTimeout(function () {
        notification.remove();
    }, NOTIFICATION_LIFETIME_MS);
}
