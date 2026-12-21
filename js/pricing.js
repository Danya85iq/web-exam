const HOLIDAYS = [
    "01-01", "01-02", "01-03", "01-04", "01-05", "01-06", "01-07", "01-08",
    "02-23", "03-08", "05-01", "05-09", "06-12", "11-04"
];

function pad2(value) {
    return String(value).padStart(2, "0");
}

function parseLocalDate(dateString) {
    const parts = dateString.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toIsoDate(date) {
    return date.getFullYear() + "-" + pad2(date.getMonth() + 1)
        + "-" + pad2(date.getDate());
}

function formatRuDate(date) {
    return pad2(date.getDate()) + "." + pad2(date.getMonth() + 1)
        + "." + date.getFullYear();
}

function addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function isWeekendOrHoliday(date) {
    const key = pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
    return date.getDay() === 0 || date.getDay() === 6
        || HOLIDAYS.includes(key);
}

function isMonthAhead(date) {
    const today = new Date();
    const limit = new Date(
        today.getFullYear(), today.getMonth() + 1, today.getDate()
    );
    return date >= limit;
}

// Формула из задания. День недели берём по дате первого занятия.
// Порядок в задании не указан, поэтому: сначала проценты (скидки и надбавки
// по очереди), затем фиксированные суммы.
function calculateOrderPrice(params) {
    const hour = params.time ? Number(params.time.slice(0, 2)) : -1;
    const multiplier = params.date && isWeekendOrHoliday(params.date) ? 1.5 : 1;
    const morningSurcharge = hour >= 9 && hour < 12 ? 400 : 0;
    const eveningSurcharge = hour >= 18 && hour < 20 ? 1000 : 0;
    const auto = {
        early_registration: Boolean(params.date) && isMonthAhead(params.date),
        group_enrollment: params.persons >= 5,
        intensive_course: params.isIntensive
    };
    const options = params.options;

    let total = (params.feePerHour * params.hours * multiplier
        + morningSurcharge + eveningSurcharge) * params.persons;
    if (auto.early_registration) {
        total *= 0.9;
    }
    if (auto.group_enrollment) {
        total *= 0.85;
    }
    if (auto.intensive_course) {
        total *= 1.2;
    }
    if (options.excursions) {
        total *= 1.25;
    }
    if (options.interactive) {
        total *= 1.5;
    }
    if (options.supplementary) {
        total += 2000 * params.persons;
    }
    if (options.personalized) {
        total += 1500 * params.weeks;
    }
    if (options.assessment) {
        total += 300;
    }
    return { total: Math.round(total), auto: auto };
}
