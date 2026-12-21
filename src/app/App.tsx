import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';
import { EditorCanvas } from '../features/editor/EditorCanvas';
import { TextDialog } from '../features/text/TextDialog';
import { BeadDialog } from '../features/palette/BeadDialog';
import { BraceletPreview } from '../features/preview/BraceletPreview';
import { ProductsScreen } from '../features/products/ProductsScreen';
import { GuideScreen } from '../features/guide/GuideScreen';
import { ProjectBar } from '../features/project/ProjectBar';
import { MoreSheet } from '../features/shell/MoreSheet';
import { QuickBar } from '../features/shell/QuickBar';
import { downloadPatternPng } from '../features/project/exportPng';
import { loadCurrentProject, startAutosave } from '../core/persistence/storage';
import { PalettePanel } from '../features/palette/PalettePanel';
import { CostPanel } from '../features/cost/CostPanel';
import { documentStore } from './document';
import { useDocumentVersion } from './useDocument';
import { useUi, type ToolId } from './store';
import { BRAND, assetUrl } from '../lib/brand';
import { t } from '../lib/i18n';
import { zoomBy } from '../render/viewport-store';
import { Num, NumPair } from '../ui/Num';
import './app.css';

const TOOLS: Array<{ id: ToolId; label: string; icon: string; key: string }> = [
  { id: 'pencil', label: t('tool.pencil'), icon: '✎', key: 'B' },
  { id: 'eraser', label: t('tool.eraser'), icon: '⌫', key: 'E' },
  { id: 'fill', label: t('tool.fill'), icon: '▨', key: 'G' },
  { id: 'eyedropper', label: t('tool.eyedropper'), icon: '◉', key: 'I' },
  { id: 'pan', label: t('tool.pan'), icon: '✥', key: 'Space' },
];

export function App(): ReactElement {
  const version = useDocumentVersion();
  const {
    tool,
    setTool,
    panel,
    setPanel,
    showAbout,
    setAbout,
    previewOpen,
    setPreviewOpen,
    guideOpen,
    setGuideOpen,
    panelOpen,
    setPanelOpen,
    setTextOpen,
  } = useUi();
  const status = useUi((state) => state.status);
  const doc = documentStore.doc;
  const canvasHost = useRef<HTMLDivElement | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadCurrentProject().then((loaded) => {
      if (!cancelled && loaded) documentStore.replaceDocument(loaded.doc);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => startAutosave(documentStore.subscribe, documentStore.getDoc, { onError: () => {} }),
    [],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
        return;
      const map: Record<string, ToolId> = {
        b: 'pencil',
        e: 'eraser',
        g: 'fill',
        i: 'eyedropper',
        ' ': 'pan',
      };
      const next = map[event.key.toLowerCase()];
      if (next) {
        event.preventDefault();
        setTool(next);
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) documentStore.redo();
        else documentStore.undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setTool]);

  const zoom = (factor: number): void => {
    const host = canvasHost.current?.querySelector('.canvas-host') as HTMLElement | null;
    const rect = host?.getBoundingClientRect();
    if (!rect) return;
    zoomBy(factor, rect.width / 2, rect.height / 2);
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__identity">
          <img
            className="topbar__mark"
            src={assetUrl(BRAND.logoMark)}
            alt=""
            width={32}
            height={32}
          />
          <div className="topbar__titles">
            <strong className="topbar__name">{t('app.name')}</strong>
            <span className="topbar__project">{doc.name}</span>
          </div>
        </div>
        <div className="topbar__actions topbar__actions--desktop">
          <ProjectBar />
          <button
            type="button"
            className="icon-button"
            onClick={() => documentStore.undo()}
            aria-label={t('editor.undo')}
            title={`${t('editor.undo')} (Ctrl+Z)`}
          >
            ↶
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => documentStore.redo()}
            aria-label={t('editor.redo')}
            title={`${t('editor.redo')} (Ctrl+Shift+Z)`}
          >
            ↷
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={() => zoom(1.2)}
            aria-label={t('editor.zoomIn')}
          >
            +
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={() => zoom(1 / 1.2)}
            aria-label={t('editor.zoomOut')}
          >
            −
          </button>
          <button
            type="button"
            className="primary-button primary-button--compact"
            onClick={() => setTextOpen(true)}
          >
            {t('text.open')}
          </button>
          <button type="button" className="ghost-button" onClick={() => setGuideOpen(true)}>
            {t('guide.title')}
          </button>
          <button type="button" className="ghost-button" onClick={() => setProductsOpen(true)}>
            {t('products.title')}
          </button>
          <button type="button" className="ghost-button" onClick={() => setPreviewOpen(true)}>
            {t('preview.title')}
          </button>
          <button type="button" className="ghost-button" onClick={() => setAbout(true)}>
            {t('editor.about')}
          </button>
        </div>
        <div className="topbar__actions topbar__actions--mobile">
          <button
            type="button"
            className="primary-button primary-button--compact topbar__export"
            onClick={() => {
              void downloadPatternPng(documentStore.doc).catch(() => {});
            }}
            title={t('file.png')}
          >
            <span aria-hidden="true">▣</span> {t('shell.export')}
          </button>
          <button
            type="button"
            className="icon-button topbar__more"
            aria-label={t('shell.more')}
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen(true)}
          >
            <span aria-hidden="true">⋯</span>
          </button>
        </div>
      </header>

      <div className="workspace">
        <nav className="toolrail" aria-label={t('tool.pencil')}>
          {TOOLS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`tool tool--${item.id}${tool === item.id ? ' tool--active' : ''}`}
              aria-pressed={tool === item.id}
              onClick={() => setTool(item.id)}
              title={`${item.label} (${item.key})`}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span className="tool__label">{item.label}</span>
            </button>
          ))}
          <button
            type="button"
            className="tool tool--sheet"
            onClick={() => setPanelOpen(!panelOpen)}
            aria-expanded={panelOpen}
          >
            <span aria-hidden="true">◍</span>
            <span className="tool__label">{t('palette.title')}</span>
          </button>
        </nav>

        <main className="stage" ref={canvasHost}>
          <EditorCanvas />
        </main>

        <QuickBar />

        <aside className={`sidebar${panelOpen ? ' sidebar--open' : ''}`}>
          <div className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={panel === 'palette'}
              className={panel === 'palette' ? 'tab tab--active' : 'tab'}
              onClick={() => setPanel('palette')}
            >
              {t('palette.title')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panel === 'cost'}
              className={panel === 'cost' ? 'tab tab--active' : 'tab'}
              onClick={() => setPanel('cost')}
            >
              {t('cost.title')}
            </button>
          </div>
          {panel === 'palette' ? <PalettePanel /> : <CostPanel />}
        </aside>
      </div>

      <footer className="statusbar">
        <span className="statusbar__item statusbar__item--cell">
          {status ? (
            <>
              {t('status.row')} <Num value={status.row + 1} numerals={doc.numerals} /> ·{' '}
              {t('status.col')} <Num value={status.col + 1} numerals={doc.numerals} />
            </>
          ) : (
            t('status.cell')
          )}
        </span>
        <span className="statusbar__item">
          {t('status.size')}:{' '}
          <NumPair left={doc.width} right={doc.height} separator="×" numerals={doc.numerals} />
        </span>
        <span className="statusbar__item statusbar__item--wide">
          {t('status.progress')}:{' '}
          <Num value={doc.progress.rows.filter((v) => v === 1).length} numerals={doc.numerals} />
        </span>
        <span className="statusbar__spacer" />
        <a
          className="statusbar__link"
          href={BRAND.makerUrl}
          target="_blank"
          rel="noreferrer noopener"
        >
          {t('footer.madeBy')}
        </a>
        <a
          className="statusbar__link"
          href={BRAND.productPageUrl}
          target="_blank"
          rel="noreferrer noopener"
        >
          {t('about.productPage')}
        </a>
      </footer>

      <TextDialog />
      <BeadDialog />

      {previewOpen ? <BraceletPreview onClose={() => setPreviewOpen(false)} /> : null}
      {guideOpen ? <GuideScreen onClose={() => setGuideOpen(false)} /> : null}
      {moreOpen ? (
        <MoreSheet
          onClose={() => setMoreOpen(false)}
          onZoom={zoom}
          onProducts={() => {
            setMoreOpen(false);
            setProductsOpen(true);
          }}
        />
      ) : null}
      {productsOpen ? <ProductsScreen onClose={() => setProductsOpen(false)} /> : null}

      {showAbout ? (
        <div className="modal" role="dialog" aria-modal="true" aria-label={t('about.title')}>
          <div className="modal__card">
            <img className="modal__logo" src={assetUrl(BRAND.logoFull)} alt={BRAND.productNameAr} />
            <h2>{t('about.title')}</h2>
            <p>{t('about.body')}</p>
            <p className="modal__links">
              <a href={BRAND.makerUrl} target="_blank" rel="noreferrer noopener">
                {BRAND.makerName}
              </a>
              <a href={BRAND.productPageUrl} target="_blank" rel="noreferrer noopener">
                {t('about.productPage')}
              </a>
              <a href={BRAND.repoUrl} target="_blank" rel="noreferrer noopener">
                {t('about.source')}
              </a>
            </p>
            <button type="button" className="primary-button" onClick={() => setAbout(false)}>
              {t('about.close')}
            </button>
          </div>
        </div>
      ) : null}
      <span className="visually-hidden" aria-live="polite">
        {t('status.beads')} <Num value={doc.cells.length} numerals={doc.numerals} /> — {version}
      </span>
    </div>
  );
}
