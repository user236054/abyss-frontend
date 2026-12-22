import { useState } from 'react';
import { Link } from 'react-router-dom';
import CommandCard, { detectSystem } from '../components/CommandCard.jsx';
import WaxSeal from '../components/WaxSeal.jsx';
import { useKeyRegistration } from '../hooks/useKeyRegistration.js';
import backgroundImage from '../assets/img/johan.jpg';
import './welcome.css';

function Underline() {
  return (
    <svg className="enc" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
      <path
        fill="currentColor"
        d="M1 5C20 2 39 6 57 4S86 1 99 3C80 5 66 7 45 6.500S15 8 1 5Z"
      />
    </svg>
  );
}

export default function WelcomePage() {
  const [system, setSystem] = useState(detectSystem);
  const [name, setName] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [holding, setHolding] = useState(false);
  const { publicKey, setPublicKey, pending, error, result, submit } = useKeyRegistration();

  const hasKey = publicKey.trim().length > 0;
  const sealed = Boolean(result);
  const nickname = (sealed && result.pseudo) || name || 'Personne';

  let epitaph = 'la pierre attend une clé';
  if (sealed) epitaph = 'tombe scellée, clé enregistrée';
  else if (hasKey) epitaph = '';

  let caption = 'maintiens la cire';
  if (sealed) caption = `scellé. Bienvenue dans le trou, ${nickname}.`;
  else if (pending) caption = 'inscription…';
  else if (!hasKey) caption = 'il manque une clé';
  else if (holding) caption = 'ne lâche pas…';

  const cmd = { system, onSystemChange: setSystem, name };

  return (
    <div className="wp">
      <div className="bg">
        <img src={backgroundImage} alt="" />
      </div>
      <div className="grain" aria-hidden="true" />

      <div className="in">
        <header className="hd">
          <div className="marque">
            <Link className="logo" to="/">HiveQG</Link>
            <div className="devise">
              Forum francophone libre, sans modération ni censure.
            </div>
          </div>
          <nav className="nav" aria-label="Principal">
            {/* <a className="on" href="#haut">bienvenue<Underline /></a> */}
            <Link to="/veillee">la veillée</Link>
            <a href="/sceller">s’enterrer</a>
            <Link to="/obole">l'obole</Link>
          </nav>
        </header>

        <section className="hero" id="haut">
          <h1>Bienvenue sur Abyss.</h1>
          <p className="chapo">
            Le forum où on te promet l’anonymat total… et où on te regarde de travers si tu oses y croire à 100%
            {/* <span className="circ"> */}
              {/* <svg viewBox="0 0 120 50" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M8 27C4 11 38 3 68 5S118 13 113 30 82 47 48 44 10 41 8 27Z"
                  fill="none"
                  stroke="#b65a3c"
                  strokeWidth="2"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg> */}
            {/* </span> */}
            .
          </p>
        </section>

        <section className="sec" id="regle">
          <div className="row">
            <div className="txt">
              <p>
                Tu es le/la bienvenu·e ici à <b>une seule condition : pas de contenu PD</b> (lien, photo,
                topics…).
              </p>
              <p>
                <b>Tout le reste ? Libre.</b> Absolument libre tant que tu respectes cette unique règle. Tu
                veux raconter ta vie, ta haine, tes théories foireuses, tes plans de domination mondiale ou
                juste insulter le système ? Vas-y.
              </p>
            </div>
            <div className="plaque">
              <div className="pl-k"></div>
              <div className="pl-big">Pas de contenu PD</div>
              <div className="pl-sub">(lien, photo, topics…)</div>
              <div className="sceau-fin">l'Unique règle</div>
            </div>
          </div>
        </section>

        <section className="sec" id="inscription">
          <h2 className="sec-h">
            L’inscription<span className="sub">(parce qu’il faut bien faire semblant d’être sérieux)</span>
          </h2>
          <p className="intro">
            On a conçu le processus pour qu’il soit le plus sobre possible. Pas de mot de passe, pas de
            « vérifie ton compte », pas de captcha à la con. <b>Juste de la crypto et de la paranoïa saine.</b>{' '}
            Étape unique qui compte vraiment : <b className="has-enc">ta clé publique<Underline /></b>.
          </p>

          <form
            className="row"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <p className="txt">
              <b>Tu as déjà une clé PGP ?</b> Colle-la dans le champ prévu et « maintiens la cire ».
            </p>
            <div>
              <label className="lab" htmlFor="champ-cle">ta clé publique</label>
              <textarea
                id="champ-cle"
                required
                spellCheck="false"
                autoComplete="off"
                maxLength={2048}
                disabled={sealed}
                aria-describedby="note-cle-privee"
                value={publicKey}
                onChange={(event) => setPublicKey(event.target.value)}
                placeholder="-----BEGIN PGP PUBLIC KEY BLOCK-----

mDMEaTCIPRYJKwYBBAHaRw8BAQdAtZddbARTJ+UVmwd6RmyiUmPXRitPKJQMAPRQ
sNI6ZFG0BGxhaW6ImQQTFgoAQRYhBNCc+2WR6jZypgRYjkHoGYAl7nuzBQJpMIg9
0ZAk6hFyg0rSH6RHfpvMNTfrpwwD0qLEq8JdWHegAP0TaDThhdV1ZQnxiJ
H1A5opdcL/7SjixaDK8TDA===Y4wL

-----END PGP PUBLIC KEY BLOCK-----"
              />
              <span className="sr-only" id="note-cle-privee">
                Seule la clé publique part au serveur. Ne colle jamais ta clé privée ici.
              </span>
              <button className="btn" type="submit" disabled={pending || sealed}>
                {/* je veux juste essayer */}
                <Underline />
              </button>
            </div>
          </form>

          <div className="row">
            <div className="txt">
              <p><b>Tu n’en as pas ?</b></p>
              <p>
                Installe <b>GnuPG</b> (ou <b>Kleopatra</b> si t’es du genre à aimer les interfaces graphiques
                qui font semblant d’être simples).
              </p>
            </div>
            <CommandCard kind="install" {...cmd} />
          </div>

          <div className="row">
            <div className="txt">
              <p>Génère une paire de clés.</p>
              <label className="cmds-nom" htmlFor="champ-nom">
                <span>ma clé s’appelle</span>
                <input
                  id="champ-nom"
                  type="text"
                  maxLength={40}
                  autoComplete="off"
                  spellCheck="false"
                  placeholder="abyss"
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value.replace(/[^A-Za-z0-9._-]/g, '').replace(/^[-.]+/, ''))
                  }
                />
              </label>
              <p className="imp">
                <strong>
                  Important pour les utilisateurs de Kleopatra et consorts : ne mets pas d’email.
                </strong>{' '}
                Mets juste un nom. Ce nom deviendra ton pseudo sur Abyss.
                <button
                  type="button"
                  className={`cav ${revealed ? 'vu' : ''}`}
                  aria-pressed={revealed}
                  title="Clique pour lever le caviardage"
                  onClick={() => setRevealed((value) => !value)}
                >
                </button>
              </p>
            </div>
            <CommandCard kind="generate" {...cmd} />
          </div>

          <div className="row">
            <p className="txt">Exporte ta clé publique et colle-la dans le champ.</p>
            <CommandCard kind="export" {...cmd} />
          </div>

          <p className="txt last">Enfin, maintiens la cire pour t’inscrire.</p>
        </section>

        <section className="sec" id="fond">
          <div className="row">
            <div className="txt">
              <h2 className="sec-h">Une fois que ta clé est enregistrée, t’es dedans.</h2>
              <p className="first">
                <b>Tu existes maintenant sous un pseudo lié à une clé.</b> C’est tout ce qu’on garantit. Le
                reste, c’est de la magie noire et de la bonne volonté collective.
              </p>
              <p className="club">
                Abyss n’est pas un club de gentlemen.<span>C’est un trou noir avec un clavier.</span>
              </p>
              <p className="conseq">Comporte-toi en conséquence.</p>
            </div>

            <div className="tombe">
              <div className={`dalle ${sealed ? 'grave' : ''}`}>
                <svg viewBox="0 0 320 400" aria-hidden="true">
                  <path d="M28 392V152C26 68 84 14 160 12c78-1 134 55 132 142v238" />
                  <path d="M44 392V156C43 80 92 31 160 29c69-1 117 48 116 128v235" />
                  <path d="M4 393c70-4 236 3 312-1" />
                  <path d="M160 52v38M146 66h28" />
                  <path d="M246 104l-9 22 12 17-7 25M237 126l-15 9M62 330l14-20-5-19 11-16M50 381l5-25m8 25 9-33m7 33 1-19m168 19-7-29m16 29 3-37m8 37 9-22" />
                </svg>
                <div className="epi">
                  <small>ci-gît</small>
                  <div className="grade">{nickname}</div>
                  <div className="bloc">{epitaph}</div>
                </div>
              </div>
              <WaxSeal
                disabled={!hasKey && !sealed}
                sealed={sealed}
                busy={pending}
                onComplete={submit}
                onHoldChange={setHolding}
                label="Maintenir pour sceller ta tombe"
              />
              <p className="cire-mot" aria-live="polite">{caption}</p>
              {error && <p className="cire-err" role="alert">{error}</p>}
              {sealed && (
                <div className="cire-fin">
                  {/* <code>{result.fingerprint}</code> */}
                  <Link to="/obole">se connecter par signature<Underline /></Link>
                </div>
              )}
            </div>
          </div>
          <div className="pied" />
        </section>
      </div>
    </div>
  );
}
