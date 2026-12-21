import { useState } from 'react';
import CommandCard, { detectSystem } from './CommandCard.jsx';

const blocks = [
  ['install', 'Installe GnuPG'],
  ['generate', 'Génère ta clé'],
  ['export', 'Exporte la clé publique'],
];

export default function CommandGuide() {
  const [system, setSystem] = useState(detectSystem);
  const [name, setName] = useState('charnier');

  return (
    <div className="registration-commands">
      <label className="cmds-nom" htmlFor="key-name">
        <span>ma clé s’appelle</span>
        <input
          id="key-name"
          value={name}
          maxLength={40}
          placeholder="charnier"
          autoComplete="off"
          spellCheck="false"
          onChange={(event) => setName(event.target.value.replace(/[^A-Za-z0-9._-]/g, '').replace(/^[-.]+/, ''))}
        />
      </label>
      {blocks.map(([kind, title]) => (
        <section className="cmd-step" key={kind}>
          <h4>{title}</h4>
          <CommandCard kind={kind} system={system} onSystemChange={setSystem} name={name} />
        </section>
      ))}
    </div>
  );
}
