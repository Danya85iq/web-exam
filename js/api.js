// По заданию api_key всегда передаётся в строке запроса
function buildUrl(path) {
    return API_BASE_URL + path + "?api_key=" + encodeURIComponent(API_KEY);
}

// PUT и POST отправляют JSON, поэтому нужны заголовок и JSON.stringify
async function apiRequest(method, path, body) {
    const options = {
        method: method,
        headers: {}
    };
    if (body !== undefined) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }
    const response = await fetch(buildUrl(path), options);
    let data = null;
    try {
        data = await response.json();
    } catch (error) {
        data = null;
    }
    if (!response.ok || (data && data.error)) {
        const serverMessage = data && data.error;
        throw new Error(serverMessage || "Ошибка запроса: " + response.status);
    }
    return data;
}

function getCourses() {
    return apiRequest("GET", "/courses");
}

function getTutors() {
    return apiRequest("GET", "/tutors");
}

function getOrders() {
    return apiRequest("GET", "/orders");
}

function createOrder(order) {
    return apiRequest("POST", "/orders", order);
}

function updateOrder(orderId, order) {
    return apiRequest("PUT", "/orders/" + orderId, order);
}

function deleteOrder(orderId) {
    return apiRequest("DELETE", "/orders/" + orderId);
}
