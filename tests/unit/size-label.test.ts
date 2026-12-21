import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SizeLabel } from '../../src/ui/SizeLabel';
import { PRODUCTS } from '../../src/data/products';
import { formatInt } from '../../src/core/cost/money';

/** Every `<span class="num">` in the markup, in document order. */
function numbersInOrder(html: string): string[] {
  return [...html.matchAll(/<span[^>]*class="num"[^>]*>([^<]*)</g)].map((match) => match[1]);
}

/**
 * A size is written width first, height second, and each number carries its own word. In an
 * Arabic line the two numbers swap places on screen, so the words are what keeps the order
 * readable. This guard fails the build if a card ever prints them the other way round, or drops
 * the words and leaves two bare numbers.
 */
describe('the size label', () => {
  it('says the width first and the height second, each with its own word', () => {
    const html = renderToStaticMarkup(
      createElement(SizeLabel, { width: 7, height: 8, numerals: 'arabic' as const }),
    );
    expect(numbersInOrder(html)).toEqual([
      formatInt(7, 'arabic'),
      formatInt(8, 'arabic'),
    ]);
    expect(html).toContain('عرض');
    expect(html).toContain('صف');
    expect(html.indexOf('عرض')).toBeLessThan(html.indexOf('صف'));
  });

  for (const product of PRODUCTS) {
    it(`${product.nameAr} prints its own width before its height`, () => {
      const doc = product.document;
      const html = renderToStaticMarkup(
        createElement(SizeLabel, {
          width: doc.width,
          height: doc.height,
          numerals: doc.numerals,
        }),
      );
      expect(numbersInOrder(html)).toEqual([
        formatInt(doc.width, doc.numerals),
        formatInt(doc.height, doc.numerals),
      ]);
    });
  }
});
