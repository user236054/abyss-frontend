import { Link } from 'react-router-dom';
import backgroundImage from '../assets/img/johan.jpg';
import './welcome.css';

export default function WelcomePage() {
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
            <Link to="/veillee">la veillée</Link>
            <Link to="/obole">l'obole</Link>
          </nav>
        </header>

        <section className="hero" id="haut">
          <h1>Bienvenue sur Abyss.</h1>
          <p className="chapo">
            Le forum où on te promet l’anonymat total… et où on te regarde de travers si tu oses y croire à 100%.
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

        <section className="welcome-actions" aria-label="Continuer">
          <Link className="welcome-primary" to="/sceller">S'enterrer</Link>
          <Link className="welcome-secondary" to="/obole">Déjà une clé ? L'Obole</Link>
        </section>
      </div>
    </div>
  );
}
