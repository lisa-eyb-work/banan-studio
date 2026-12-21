import { useState, type ReactElement } from 'react';
import { documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { useUi } from '../../app/store';
import { ImportFailure } from '../../core/io/errors';
import { downloadProject, readProjectFile } from '../../core/persistence/transfer';
import { saveCurrentProject } from '../../core/persistence/storage';
import { t } from '../../lib/i18n';
import { downloadPatternPng } from '../project/exportPng';
import { downloadPatternPdf } from '../project/exportPdf';

interface MoreSheetProps {
  onClose: () => void;
  onZoom: (factor: number) => void;
  onProducts: () => void;
}

interface Row {
  key: string;
  label: string;
  icon: string;
  run: () => void;
}

/**
 * Everything that does not fit in the phone header lives here: one tap opens a bottom sheet with
 * full-height rows, so nothing is crammed into the bar and nothing is hidden without a label.
 */
export function MoreSheet({ onClose, onZoom, onProducts }: MoreSheetProps): ReactElement {
  const version = useDocumentVersion();
  const doc = documentStore.doc;
  const showGrid = useUi((state) => state.showGrid);
  const toggleGrid = useUi((state) => state.toggleGrid);
  const setTextOpen = useUi((state) => state.setTextOpen);
  const setPreviewOpen = useUi((state) => state.setPreviewOpen);
  const setGuideOpen = useUi((state) => state.setGuideOpen);
  const setAbout = useUi((state) => state.setAbout);
  const [note, setNote] = useState<string | null>(null);

  const run = (action: () => void) => () => {
    action();
    onClose();
  };

  const importFile = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    try {
      const parsed = await readProjectFile(file);
      documentStore.replaceDocument(parsed);
      await saveCurrentProject(parsed);
      setNote(t('file.imported'));
    } catch (failure) {
      setNote(
        failure instanceof ImportFailure
          ? `${t('file.importFailed')} (${failure.errors[0]?.code ?? 'invalid-field'})`
          : t('file.importFailed'),
      );
    }
  };

  const rows: Row[] = [
    {
      key: 'products',
      label: t('products.title'),
      icon: '▦',
      run: run(() => onProducts()),
    },
    { key: 'undo', label: t('editor.undo'), icon: '↶', run: run(() => documentStore.undo()) },
    { key: 'redo', label: t('editor.redo'), icon: '↷', run: run(() => documentStore.redo()) },
    { key: 'zoomin', label: t('editor.zoomIn'), icon: '＋', run: run(() => onZoom(1.2)) },
    { key: 'zoomout', label: t('editor.zoomOut'), icon: '－', run: run(() => onZoom(1 / 1.2)) },
    { key: 'text', label: t('text.open'), icon: 'ن', run: run(() => setTextOpen(true)) },
    {
      key: 'guide',
      label: t('guide.title'),
      icon: '≡',
      run: run(() => setGuideOpen(true)),
    },
    {
      key: 'preview',
      label: t('preview.title'),
      icon: '◎',
      run: run(() => setPreviewOpen(true)),
    },
    {
      key: 'png',
      label: t('file.png'),
      icon: '▣',
      run: run(() => {
        void downloadPatternPng(documentStore.doc).catch(() => setNote(t('file.saveFailed')));
      }),
    },
    {
      key: 'pdf',
      label: t('pdf.title'),
      icon: '⎙',
      run: run(() => {
        void downloadPatternPdf(documentStore.doc).catch(() => setNote(t('file.saveFailed')));
      }),
    },
    { key: 'export', label: t('file.export'), icon: '⤒', run: run(() => downloadProject(doc)) },
    {
      key: 'grid',
      label: `${t('editor.grid')} ${showGrid ? t('shell.on') : t('shell.off')}`,
      icon: '▦',
      run: run(toggleGrid),
    },
    { key: 'about', label: t('editor.about'), icon: '؟', run: run(() => setAbout(true)) },
  ];

  return (
    <div className="sheet-layer" role="presentation" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t('shell.more')}
        data-version={version}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet__grip" aria-hidden="true" />
        <h2 className="sheet__title">{t('shell.more')}</h2>
        <div className="sheet__grid">
          {rows.map((row) => (
            <button key={row.key} type="button" className="sheet__row" onClick={row.run}>
              <span className="sheet__icon" aria-hidden="true">
                {row.icon}
              </span>
              <span className="sheet__label">{row.label}</span>
            </button>
          ))}
          <label className="sheet__row sheet__row--file">
            <span className="sheet__icon" aria-hidden="true">
              ⤓
            </span>
            <span className="sheet__label">{t('file.import')}</span>
            <input
              type="file"
              accept="application/json,.json"
              className="visually-hidden"
              onChange={(event) => {
                void importFile(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </label>
        </div>
        {note ? (
          <p className="sheet__note" role="alert">
            {note}
          </p>
        ) : null}
        <button type="button" className="primary-button sheet__close" onClick={onClose}>
          {t('about.close')}
        </button>
      </div>
    </div>
  );
}
