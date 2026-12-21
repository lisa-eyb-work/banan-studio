import { useRef, useState, type ReactElement } from 'react';
import { braceletDocument, demoDocument, documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { ImportFailure } from '../../core/io/errors';
import { downloadProject, readProjectFile } from '../../core/persistence/transfer';
import { saveCurrentProject } from '../../core/persistence/storage';
import { t } from '../../lib/i18n';
import { craftOf, type CraftId } from '../../core/model/document';
import { FLAGS } from '../../lib/flags';
import { downloadPatternPng } from './exportPng';
import { downloadPatternPdf } from './exportPdf';

/**
 * Save, export and import. The status chip is deliberately plain text: the user should be able to
 * read "محفوظ" and stop wondering whether their work is safe.
 */
export function ProjectBar(): ReactElement {
  const version = useDocumentVersion();
  const doc = documentStore.doc;
  const input = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [error, setError] = useState<string | null>(null);

  const saveNow = async (): Promise<void> => {
    setStatus('saving');
    try {
      await saveCurrentProject(documentStore.doc);
      setStatus('saved');
    } catch {
      setStatus('failed');
    }
  };

  const exportFile = (): void => {
    downloadProject(documentStore.doc);
    void saveNow();
  };

  const importFile = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    setError(null);
    try {
      const parsed = await readProjectFile(file);
      documentStore.replaceDocument(parsed);
      setStatus('saved');
      await saveCurrentProject(parsed);
    } catch (failure) {
      setError(
        failure instanceof ImportFailure
          ? `${t('file.importFailed')} (${failure.errors[0]?.code ?? 'invalid-field'})`
          : t('file.importFailed'),
      );
    }
  };

  const label =
    status === 'saving'
      ? t('file.saving')
      : status === 'failed'
        ? t('file.saveFailed')
        : status === 'saved'
          ? t('file.saved')
          : t('file.autosave');

  return (
    <div className="project-bar" data-version={version}>
      <select
        hidden={!FLAGS.beads}
        className="project-bar__craft"
        value={craftOf(doc)}
        aria-label={t('craft.beads')}
        onChange={(event) => {
          const next = event.target.value as CraftId;
          documentStore.replaceDocument(next === 'knots' ? braceletDocument : demoDocument);
          setStatus('idle');
        }}
      >
        <option value="beads">{t('craft.beads')}</option>
        <option value="knots">{t('craft.knots')}</option>
      </select>
      <span className={`project-bar__state project-bar__state--${status}`}>{label}</span>
      <button
        type="button"
        className="ghost-button ghost-button--small"
        onClick={exportFile}
        aria-label={t('file.export')}
        title={t('file.export')}
      >
        <span aria-hidden="true">⤒</span>
        <span className="project-bar__label">{t('file.export')}</span>
      </button>
      <button
        type="button"
        className="ghost-button ghost-button--small project-bar__png"
        onClick={() => {
          void downloadPatternPng(documentStore.doc).catch(() => setStatus('failed'));
        }}
        aria-label={t('file.png')}
        title={t('file.png')}
      >
        <span aria-hidden="true">▣</span>
        <span className="project-bar__label">{t('file.png')}</span>
      </button>
      <button
        type="button"
        className="ghost-button ghost-button--small"
        onClick={() => {
          void downloadPatternPdf(documentStore.doc).catch(() => setStatus('failed'));
        }}
        aria-label={t('pdf.title')}
        title={t('pdf.title')}
      >
        <span aria-hidden="true">⎙</span>
        <span className="project-bar__label">{t('pdf.title')}</span>
      </button>
      <button
        type="button"
        className="ghost-button ghost-button--small"
        onClick={() => input.current?.click()}
        aria-label={t('file.import')}
        title={t('file.import')}
      >
        <span aria-hidden="true">⤓</span>
        <span className="project-bar__label">{t('file.import')}</span>
      </button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="visually-hidden"
        onChange={(event) => {
          void importFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {error ? (
        <p className="project-bar__error" role="alert">
          {error}
        </p>
      ) : null}
      <span className="visually-hidden">{doc.name}</span>
    </div>
  );
}
