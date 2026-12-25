import { describe, expect, it } from 'vitest';
import {
    additionalDocumentReferenceSchema,
    date,
    exampleCreditNote,
    exampleInvoice,
    PeppolToolkit,
} from '../src';
import getDateString from '../src/helpers/getDateString';

const toolkit = new PeppolToolkit();

describe('date validation and getDateString (#36)', () => {
    it('throws RangeError for an invalid Date object', () => {
        expect(() => getDateString(new Date('invalid'))).toThrow(RangeError);
        expect(() => getDateString(new Date('invalid'))).toThrow(
            /Invalid Date/
        );
    });

    it('throws RangeError for malformed or impossible date strings', () => {
        for (const bad of [
            '',
            'not-a-date',
            '2026-02-30',
            '2025-02-29',
            '2026-13-01',
            '2026-5-1',
            '2026-05-15T00:00:00Z',
        ]) {
            expect(() => getDateString(bad), bad).toThrow(RangeError);
            expect(() => getDateString(bad), bad).toThrow(
                /Invalid date string/
            );
        }
    });

    it('accepts a valid leap-day ISO date string', () => {
        expect(getDateString('2024-02-29')).toBe('2024-02-29');
    });

    it('date Zod schema accepts valid YYYY-MM-DD strings and Date objects and rejects invalid inputs', () => {
        expect(date.safeParse('2026-05-15').success).toBe(true);
        expect(date.safeParse('2024-02-29').success).toBe(true);
        expect(date.safeParse(new Date(2026, 4, 15)).success).toBe(true);

        expect(date.safeParse('').success).toBe(false);
        expect(date.safeParse('invalid').success).toBe(false);
        expect(date.safeParse('2026-02-30').success).toBe(false);
        expect(date.safeParse('2025-02-29').success).toBe(false);
        expect(date.safeParse('2026-05-15T00:00:00Z').success).toBe(false);
        expect(date.safeParse(new Date('invalid')).success).toBe(false);
    });

    it('throws instead of emitting NaN-NaN-NaN when building with an invalid Date', () => {
        expect(() =>
            toolkit.invoiceToPeppolUBL({
                ...exampleInvoice,
                issueDate: new Date('invalid'),
            })
        ).toThrow(/Invalid Date/);

        expect(() =>
            toolkit.creditNoteToPeppolUBL({
                ...exampleCreditNote,
                issueDate: new Date('invalid'),
            })
        ).toThrow(/Invalid Date/);
    });
});

describe('credit note and invoice required header fields (#36)', () => {
    it('throws TypeError instead of substituting AUTOGENERATE for an empty credit note ID', () => {
        expect(() =>
            toolkit.creditNoteToPeppolUBL({
                ...exampleCreditNote,
                ID: '',
            })
        ).toThrow(/Missing required creditNote\.ID/);

        expect(() =>
            toolkit.creditNoteToPeppolUBL({
                ...exampleCreditNote,
                ID: '   ',
            })
        ).toThrow(/Missing required creditNote\.ID/);
    });

    it('throws TypeError for an empty invoice ID consistently with credit notes', () => {
        expect(() =>
            toolkit.invoiceToPeppolUBL({
                ...exampleInvoice,
                ID: '',
            })
        ).toThrow(/Missing required invoice\.ID/);
    });

    it('throws TypeError instead of silently falling back to 381 or EUR on credit notes', () => {
        expect(() =>
            toolkit.creditNoteToPeppolUBL({
                ...exampleCreditNote,
                creditNoteTypeCode:
                    undefined as unknown as typeof exampleCreditNote.creditNoteTypeCode,
            })
        ).toThrow(/Missing required creditNote\.creditNoteTypeCode/);

        expect(() =>
            toolkit.creditNoteToPeppolUBL({
                ...exampleCreditNote,
                documentCurrencyCode:
                    '' as unknown as typeof exampleCreditNote.documentCurrencyCode,
            })
        ).toThrow(/Missing required creditNote\.documentCurrencyCode/);
    });
});

describe('embedded attachment mimeCode and filename validation (#36)', () => {
    it('throws descriptive TypeError instead of emitting empty mimeCode/filename attributes', () => {
        expect(() =>
            toolkit.invoiceToPeppolUBL({
                ...exampleInvoice,
                additionalDocumentReference: [
                    {
                        id: 'DOC1',
                        attachment: {
                            embeddedDocumentBinaryObject: 'aGVsbG8=',
                        },
                    },
                ],
            })
        ).toThrow(/Missing required mimeCode.*DOC1/);

        expect(() =>
            toolkit.invoiceToPeppolUBL({
                ...exampleInvoice,
                additionalDocumentReference: [
                    {
                        id: 'DOC1',
                        attachment: {
                            embeddedDocumentBinaryObject: 'aGVsbG8=',
                            mimeCode: 'application/pdf',
                        },
                    },
                ],
            })
        ).toThrow(/Missing required filename.*DOC1/);

        expect(() =>
            toolkit.creditNoteToPeppolUBL({
                ...exampleCreditNote,
                additionalDocumentReference: [
                    {
                        id: 'DOC2',
                        attachment: {
                            embeddedDocumentBinaryObject: 'aGVsbG8=',
                            filename: 'invoice.pdf',
                        },
                    },
                ],
            })
        ).toThrow(/Missing required mimeCode.*DOC2/);
    });

    it('allows valid embedded attachments with mimeCode and filename', () => {
        const xml = toolkit.invoiceToPeppolUBL({
            ...exampleInvoice,
            additionalDocumentReference: [
                {
                    id: 'DOC-OK',
                    attachment: {
                        embeddedDocumentBinaryObject: 'aGVsbG8=',
                        mimeCode: 'application/pdf',
                        filename: 'supporting.pdf',
                    },
                },
            ],
        });
        expect(xml).toContain(
            '<cbc:EmbeddedDocumentBinaryObject mimeCode="application/pdf" filename="supporting.pdf">aGVsbG8=</cbc:EmbeddedDocumentBinaryObject>'
        );
    });

    it('allows externalReference attachments without mimeCode or filename', () => {
        const xml = toolkit.invoiceToPeppolUBL({
            ...exampleInvoice,
            additionalDocumentReference: [
                {
                    id: 'DOC-EXT',
                    attachment: {
                        externalReference: 'https://example.com/spec.pdf',
                    },
                },
            ],
        });
        expect(xml).toContain(
            '<cbc:URI>https://example.com/spec.pdf</cbc:URI>'
        );
        expect(xml).not.toContain('EmbeddedDocumentBinaryObject');
    });

    it('additionalDocumentReferenceSchema rejects embedded binary objects missing mimeCode or filename', () => {
        expect(
            additionalDocumentReferenceSchema.safeParse({
                id: 'DOC1',
                attachment: { embeddedDocumentBinaryObject: 'aGVsbG8=' },
            }).success
        ).toBe(false);

        expect(
            additionalDocumentReferenceSchema.safeParse({
                id: 'DOC1',
                attachment: {
                    embeddedDocumentBinaryObject: 'aGVsbG8=',
                    mimeCode: 'application/pdf',
                    filename: 'doc.pdf',
                },
            }).success
        ).toBe(true);

        expect(
            additionalDocumentReferenceSchema.safeParse({
                id: 'DOC-EXT',
                attachment: {
                    externalReference: 'https://example.com/spec.pdf',
                },
            }).success
        ).toBe(true);
    });
});
