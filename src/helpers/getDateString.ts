const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Checks whether a string is a valid calendar date in YYYY-MM-DD format
 * @param value The string to validate
 */
export function isValidIsoDateString(value: string): boolean {
    const match = ISO_DATE_RE.exec(value);
    if (!match) {
        return false;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) {
        return false;
    }

    const utc = new Date(Date.UTC(year, month - 1, day));
    return (
        utc.getUTCFullYear() === year &&
        utc.getUTCMonth() === month - 1 &&
        utc.getUTCDate() === day
    );
}

/**
 * Get a date string from a Date object or a string
 * @param date
 */
export default function getDateString(date: Date | string) {
    if (typeof date === 'string') {
        if (!isValidIsoDateString(date)) {
            throw new RangeError(
                `Invalid date string "${date}": expected a valid YYYY-MM-DD date`
            );
        }
        return date;
    }

    if (Number.isNaN(date.getTime())) {
        throw new RangeError('Invalid Date object');
    }

    const year = date.getFullYear();
    if (year < 0 || year > 9999) {
        throw new RangeError(
            `Date year ${year} is out of range for YYYY-MM-DD format`
        );
    }

    // Don't use toISOString() as it may return a different day depending on the timezone
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${String(year).padStart(4, '0')}-${month}-${day}`;
}
