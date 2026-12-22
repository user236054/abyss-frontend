import { useState } from 'react';
import { Link } from 'react-router-dom';
import CommandCard, { detectSystem } from '../components/CommandCard.jsx';
import KeyRegistrationForm from '../components/KeyRegistrationForm.jsx';
import WaxSeal from '../components/WaxSeal.jsx';
import { useKeyRegistration } from '../hooks/useKeyRegistration.js';

export default function RegistrationPage() {
  const [system, setSystem] = useState(detectSystem);
  const [name, setName] = useState('');
  const [holding, setHolding] = useState(false);
  const { publicKey, setPublicKey, pending, error, result, submit } = useKeyRegistration();
  const hasKey = publicKey.trim().length > 0;
  const nickname = (result && result.pseudo) || name || 'Personne';

  let epitaph = 'la pierre attend une clé';
  if (result) epitaph = 'tombe scellée, clé enregistrée';
  else if (hasKey) epitaph = '';

  let caption = 'maintiens la cire';
  if (result) caption = `scellé. Bienvenue dans le trou, ${nickname}.`;
  else if (pending) caption = 'inscription…';
  else if (!hasKey) caption = 'il manque une clé';
  else if (holding) caption = 'ne lâche pas…';

  return (
    <section className="page-section registration-page">
      <h1 className="page-title">Se faire ensevelir</h1>
      <p className="page-lead">
        {/* On ne te demandera ni ton nom ni ton adresse. Apporte une clé, le charnier gravera le reste. */}
        Le processus est conçu pour être le plus sobre possible. Pas de mot de passe, pas de
          « vérifie ton compte », pas de captcha à la con. <b>Juste de la cryptographie et de la paranoïa saine.</b>{' '}Seul ta clé public compte vraiment.
          <p>
          Si t'as déja une clé public, pas la peine de suivre toutes ses instructions, tu peux la coller diretement dans la textarea puis maintenir la cire pour l'ensevelir. Dans le cas contraire suis les instructions
          </p>
      </p>

      {/* <div className="registration-intro">
        <h2 className="registration-intro-title">
          L’inscription<span>(parce qu’il faut bien faire semblant d’être sérieux)</span>
        </h2> */}
        {/* <p>
          On a conçu le processus pour qu’il soit le plus sobre possible. Pas de mot de passe, pas de
          « vérifie ton compte », pas de captcha à la con. <b>Juste de la crypto et de la paranoïa saine.</b>{' '}
          Étape unique qui compte vraiment : <b>ta clé publique</b>.
        </p> */}
      {/* </div> */}

      <div className="registration-steps">
        <section className="registration-step" aria-labelledby="registration-step-install">
          <div className="registration-step-copy">
            <h2 id="registration-step-install">Installer GnuPG ou Kleopatra</h2>
            {/* <p><b>Tu n’en as pas ?</b></p> */}
            <p>
              Installe <b>GnuPG</b> (ou <b>Kleopatra</b> si t’es du genre à aimer les interfaces graphiques
              qui font semblant d’être simples).
            </p>
          </div>
          <CommandCard kind="install" system={system} onSystemChange={setSystem} name={name} />
        </section>

        <section className="registration-step" aria-labelledby="registration-step-generate">
          <div className="registration-step-copy">
            <h2 id="registration-step-generate">Générer la paire de clés</h2>
            {/* <p>Génère une paire de clés.</p> */}
            <label className="cmds-nom" htmlFor="registration-key-name">
              <span>ma clé s’appelle</span>
              <input
                id="registration-key-name"
                value={name}
                maxLength={40}
                placeholder="abyss"
                autoComplete="off"
                spellCheck="false"
                onChange={(event) => setName(event.target.value.replace(/[^A-Za-z0-9._-]/g, '').replace(/^[-.]+/, ''))}
              />
            </label>
            <p className="registration-warning">
              <strong>Important pour les users de Kleopatra et consorts : ne mets pas d’email.
              Mets juste un nom. Ce nom deviendra ton pseudo sur Abyss.
              </strong>{' '}
            </p>
          </div>
          <CommandCard kind="generate" system={system} onSystemChange={setSystem} name={name} />
        </section>

        <section className="registration-step" aria-labelledby="registration-step-export">
          <div className="registration-step-copy">
            <h2 id="registration-step-export">Exporter la clé publique et la coller</h2>
            <p>
              {/* <b>Tu as déjà une clé PGP ?</b> Colle-la dans le champ prévu et « maintiens la cire ». */}
            </p>
            {/* <p>Exporte ta clé publique et colle-la dans le champ.</p> */}
            <KeyRegistrationForm
              publicKey={publicKey}
              setPublicKey={setPublicKey}
              pending={pending}
              error={error}
              result={result}
              submit={submit}
            />
          </div>
          <CommandCard kind="export" system={system} onSystemChange={setSystem} name={name} />
        </section>

        <section className="registration-step registration-step-final" aria-labelledby="registration-step-seal">
          <div className="registration-step-copy">
            <h2 id="registration-step-seal">Maintenir la cire</h2>
            {/* <p>Enfin, maintiens la cire pour t’inscrire.</p> */}
          </div>
          <aside className="tombe">
            <div className={`dalle ${result ? 'grave' : ''}`}>
              <svg viewBox="0 0 320 400" aria-hidden="true">
                <path className="trait" pathLength="1" d="M28 392V152C26 68 84 14 160 12c78-1 134 55 132 142v238" />
                <path className="trait" pathLength="1" d="M44 392V156C43 80 92 31 160 29c69-1 117 48 116 128v235" />
                <path className="trait" pathLength="1" d="M4 393c70-4 236 3 312-1" />
                <path className="trait" pathLength="1" d="M160 52v38M146 66h28" />
                <path d="M246 104l-9 22 12 17-7 25M237 126l-15 9M62 330l14-20-5-19 11-16M50 381l5-25m8 25 9-33m7 33 1-19m168 19-7-29m16 29 3-37m8 37 9-22" />
              </svg>
              <div className="epi">
                <small>ci-gît</small>
                <strong className="grade">{result?.pseudo || ''}</strong>
                <span>{epitaph}</span>
              </div>
            </div>
            <WaxSeal
              disabled={!hasKey || pending || Boolean(result)}
              sealed={Boolean(result)}
              busy={pending}
              onComplete={submit}
              onHoldChange={setHolding}
              label={result ? 'Tombe scellée' : 'Maintenir pour sceller ta tombe'}
            />
            <p className="cire-mot" aria-live="polite">{caption}</p>
            {error && <p className="cire-err" role="alert">{error}</p>}
            <Link className="text-link" to="/obole">j’ai déjà un compte</Link>
          </aside>
        </section>
      </div>

      <section className="registration-after">
        <div>
          <h2>Une fois que ta clé est enregistrée, t’es dedans.</h2>
          <p>
            <b>Tu existes maintenant sous un pseudo lié à une clé.</b> C’est tout ce qu’on garantit. Le
            reste, c’est de la magie noire et de la bonne volonté collective.
          </p>
          <p className="club">
            Abyss n’est pas un club de gentlemen.<span>C’est un trou noir avec un clavier.</span>
          </p>
          <p className="conseq">Comporte-toi en conséquence.</p>
        </div>
      </section>
    </section>
  );
}
