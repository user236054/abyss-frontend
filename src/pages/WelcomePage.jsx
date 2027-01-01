import { Link } from 'react-router-dom';
import './welcome.css';

export default function WelcomePage() {
  return (
    <div className="wp">
      <div className="johan" aria-hidden="true" />
      <div className="welcome-page">
        <header className="welcome-header">
          <Link className="marque" to="/">HiveQG</Link>
          <span className="slogan">Forum libre, sans modération ni censure.</span>
        </header>
        <nav className="welcome-nav">
          <Link to="/veillee">La Veillée</Link>
          <Link to="/obole">L'Obole</Link>
        </nav>

        <main className="welcome-main">
          <div className="welcome-col welcome-gauche">
            <h1>Bienvenue sur Abyss</h1>
            <p className="welcome-sous">Le forum où on te promet l'anonymat total… <br />et où on te regarde de travers si tu oses y croire à 100%.</p>
            <div className="welcome-actions">
              {/* <Link className="btn" to="/sceller">S'enterrer</Link> */}
              <Link className="button button-primary" to="/sceller">S'enterrer</Link>
              <Link className="btn second" to="/obole">Déjà une clé ? L'Obole</Link>
            </div>
          </div>
          <div className="welcome-col welcome-droite">
            <p className="welcome-regle"><span></span>Tu es le/la bienvenu·e ici à une seule condition : pas de contenu pédo(lien, images, topics…).</p>
            <p>Tout le reste ? Libre.Absolument libre tant que tu respectes cette unique règle.</p>
            <p>Tu veux raconter ta vie, ta haine, tes théories foireuses, tes plans de domination mondiale ou juste insulter le système ? Vas-y.</p>
          </div>
        </main>
      </div>
    </div>
  );
}
