import { useState } from 'react';
import RichText from './RichText.jsx';

const colors = ['braise', 'sauge', 'ocre', 'nuit'];

export default function MarkdownEditor({ value, onChange, placeholder, id, maxLength = 20000 }) {
  const [preview, setPreview] = useState(false);

  function wrap(before, after = before, fallback = 'texte') {
    const textarea = document.getElementById(id);
    if (!(textarea instanceof HTMLTextAreaElement)) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || fallback;
    const insertion = `${before}${selected}${after}`;
    onChange(`${value.slice(0, start)}${insertion}${value.slice(end)}`);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function quoteSelection() {
    const textarea = document.getElementById(id);
    if (!(textarea instanceof HTMLTextAreaElement)) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || 'citation';
    const quoted = selected.split('\n').map((line) => `> ${line}`).join('\n');
    onChange(`${value.slice(0, start)}${quoted}\n${value.slice(end)}`);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + quoted.length + 1, start + quoted.length + 1);
    });
  }

  function insertLink() {
    const textarea = document.getElementById(id);
    if (!(textarea instanceof HTMLTextAreaElement)) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const label = value.slice(start, end) || 'lien';
    const insertion = `[${label}](https://)`;
    onChange(`${value.slice(0, start)}${insertion}${value.slice(end)}`);
    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + label.length + 11;
      textarea.setSelectionRange(cursor, cursor);
    });
  }

  return (
    <div className="abyss-editor">
      <div className="abyss-editor-toolbar" role="toolbar" aria-label="Mise en forme">
        <button type="button" title="Gras" aria-label="Gras" onClick={() => wrap('**')}><b>G</b></button>
        <button type="button" title="Italique" aria-label="Italique" onClick={() => wrap('*')}><i>I</i></button>
        <button
          type="button"
          title="Lien"
          aria-label="Lien"
          onClick={insertLink}
        >
          lien
        </button>
        <button type="button" title="Code en ligne" aria-label="Code en ligne" onClick={() => wrap('`')}>&lt;/&gt;</button>
        <button
          type="button"
          title="Bloc de code"
          aria-label="Bloc de code"
          onClick={() => wrap('```\n', '\n```', 'code')}
        >
          {'{ }'}
        </button>
        <button type="button" title="Citation" aria-label="Citation" onClick={quoteSelection}>❝</button>
        {colors.map((color) => (
          <button
            className={`abyss-color-dot color-${color}`}
            type="button"
            key={color}
            title={`Couleur ${color}`}
            aria-label={`Couleur ${color}`}
            onClick={() => wrap(`{${color}}`, `{/${color}}`)}
          />
        ))}
        <div className="abyss-editor-tabs" role="group" aria-label="Mode de l’éditeur">
          <button type="button" className={!preview ? 'active' : ''} aria-pressed={!preview} onClick={() => setPreview(false)}>
            Écrire
          </button>
          <button type="button" className={preview ? 'active' : ''} aria-pressed={preview} onClick={() => setPreview(true)}>
            Aperçu
          </button>
        </div>
      </div>
      {preview ? (
        <div className="abyss-editor-preview">
          {value ? <RichText>{value}</RichText> : <span className="field-note">Rien à montrer.</span>}
        </div>
      ) : (
        <textarea
          id={id}
          aria-label={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          rows={6}
        />
      )}
    </div>
  );
}
