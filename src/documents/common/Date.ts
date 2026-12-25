import { z } from 'zod';
import { isValidIsoDateString } from '../../helpers/getDateString';

export const date = z.union([
    z.string().refine(isValidIsoDateString, {
        message: 'Invalid date string: expected a valid YYYY-MM-DD date',
    }),
    z.date().refine((value) => !Number.isNaN(value.getTime()), {
        message: 'Invalid Date object',
    }),
]);
