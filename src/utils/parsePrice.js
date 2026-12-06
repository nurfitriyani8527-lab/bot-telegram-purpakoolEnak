function parsePrice(value) {
    const match = String(value).trim().toLowerCase()
        .match(/^(\d+(?:[.,]\d+)?)(k|rb|m|jt)?$/);

    if (!match) return null;

    let price = Number(match[1].replace(",", "."));
    const unit = match[2];

    if (unit === "k" || unit === "rb") {
        price *= 1000;
    }

    if (unit === "m" || unit === "jt") {
        price *= 1000000;
    }

    return Number.isSafeInteger(price) && price > 0
        ? price
        : null;
}

module.exports = { parsePrice };