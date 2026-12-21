import { useEffect, useRef, type ReactElement } from 'react';
import { documentStore } from '../../app/document';
import { t } from '../../lib/i18n';
import { Num } from '../../ui/Num';
import { IMAGE_DEFAULTS, imageSize, paintPattern } from '../../render/export-image';
import { PRODUCTS, blankOf, type Product } from '../../data/products';

/** Draws the piece once, small, so the catalogue shows the pattern itself and not a stock image. */
function Thumbnail({ product }: { product: Product }): ReactElement {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const size = imageSize(product.document, IMAGE_DEFAULTS);
    const scale = Math.min(160 / size.width, 220 / size.height, 1);
    canvas.width = Math.max(1, Math.round(size.width * scale));
    canvas.height = Math.max(1, Math.round(size.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return;
    const source = document.createElement('canvas');
    source.width = size.width;
    source.height = size.height;
    const sourceContext = source.getContext('2d');
    if (!sourceContext) return;
    paintPattern(sourceContext, product.document, IMAGE_DEFAULTS);
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
  }, [product]);
  return <canvas ref={ref} className="product__thumb" aria-hidden="true" />;
}

export function ProductsScreen({ onClose }: { onClose: () => void }): ReactElement {
  const open = (doc: Parameters<typeof documentStore.replaceDocument>[0]): void => {
    documentStore.replaceDocument(doc);
    onClose();
  };
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={t('products.title')}>
      <div className="modal__card modal__card--wide">
        <header className="products__head">
          <div>
            <h2>{t('products.title')}</h2>
            <p className="preview__hint">{t('products.hint')}</p>
          </div>
          <button type="button" className="ghost-button" onClick={onClose}>
            {t('common.close')}
          </button>
        </header>
        <ul className="products__grid">
          {PRODUCTS.map((product) => (
            <li key={product.id} className="product">
              <Thumbnail product={product} />
              <h3>{product.nameAr}</h3>
              <p className="product__meta">
                {product.kindAr} · {product.stitchAr}
              </p>
              <p className="product__size">
                {t('status.size')}:{' '}
                <Num value={product.document.width} numerals={product.document.numerals} /> ×{' '}
                <Num value={product.document.height} numerals={product.document.numerals} />
              </p>
              <div className="product__actions">
                <button
                  type="button"
                  className="primary-button primary-button--compact"
                  onClick={() => open(product.document)}
                >
                  {t('products.coloured')}
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => open(blankOf(product))}
                >
                  {t('products.blank')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
