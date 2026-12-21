async function submitOrder() {
    const button = document.getElementById("order-submit");
    button.disabled = true;
    try {
        await createOrder(collectOrderData());
        closeOrderForm();
        showNotification("Заявка успешно оформлена", "success");
    } catch (error) {
        showNotification(
            "Не удалось оформить заявку: " + error.message, "danger"
        );
    } finally {
        button.disabled = false;
    }
}

function initOrderSubmit() {
    setOrderSubmitHandler(submitOrder);
}
