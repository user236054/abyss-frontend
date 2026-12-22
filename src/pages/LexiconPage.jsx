import { useMemo, useState } from 'react';
import Icon from '../components/Icons.jsx';

const entries = [
  ['Le lieu', [
    ['Charnier', 'Le forum lui-même : la fosse commune des sans-nom.'],
    ['La veillée', 'La page d’accueil, où l’on lit les sujets actifs.'],
    ['Fosse', 'Un sujet de discussion, affiché comme une pierre tombale.'],
    ['Sous la nappe', 'Les sujets anciens, progressivement enfouis dans le registre.'],
    ['Mur des âmes', 'L’illustration au pied de la page.'],
  ]],
  ['Les gestes', [
    ['Inhumer', 'Créer un sujet.'],
    ['Épitaphe', 'Le titre du sujet.'],
    ['Dépouille', 'Le contenu du sujet.'],
    ['Râle', 'Une réponse dans un sujet.'],
    ['Gémir', 'Publier une réponse.'],
    ['Remontée', 'Une fosse revient en surface quand une nouvelle réponse la fait remonter.'],
    ['Offrande', 'La maquette prévoit des marques sans nom, mais l’API ne propose pas de route pour les enregistrer.'],
    ['Caviarder', 'Masquer visuellement un passage entre ||deux barres||. Le texte reste dans le contenu envoyé à l’API.'],
    ['Éphémère', 'La maquette prévoit une fosse engloutie après sept réponses ; l’API ne prend pas en charge cette option.'],
    ['Exhumer', 'Ouvrir un sujet.'],
  ]],
  ['L’identité', [
    ['Sceau', 'L’empreinte de ta clé publique, utilisée comme identifiant.'],
    ['Sans visage', 'Publier sans afficher le pseudo dans l’interface.'],
    ['S’enterrer', 'Créer un compte en inscrivant une clé publique OpenPGP.'],
    ['Registre', 'La liste des clés inscrites, exposée par l’API.'],
    ['Ton âme', 'La fiche de ton compte et de ton profil.'],
    ['Brûler le sceau', 'Se déconnecter et révoquer le token courant côté API.'],
  ]],
  ['La cryptographie', [
    ['PGP', 'Un standard de chiffrement et de signature à deux clés.'],
    ['Clé publique', 'La partie partagée qui permet d’identifier la clé et de vérifier une signature.'],
    ['Clé privée', 'La partie secrète qui signe. Elle reste dans le trousseau GnuPG de la personne et n’est jamais envoyée au serveur.'],
    ['L’obole', 'La connexion : un défi est signé dans le terminal avec GnuPG, puis vérifié par le serveur.'],
    ['Pièce', 'Le challenge aléatoire du serveur, associé à un identifiant et valable cinq minutes.'],
    ['Passeur', 'Le serveur qui délivre le challenge puis vérifie la signature.'],
    ['Pièce scellée', 'Le bloc complet produit par gpg --clearsign puis vérifié par le serveur.'],
    ['Cryptex', 'Un outil AES-GCM local qui ne transmet pas les messages à l’API.'],
    ['Puits', 'Les murmures qui disparaissent au bout d’une minute.'],
  ]],
  ['La compagnie', [
    ['Corbeau', 'Il peut être déplacé ou désactivé depuis les contrôles du site.'],
  ]],
];

export default function LexiconPage() {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('fr');
    return entries.map(([chapter, words]) => [
      chapter,
      words.filter(([word, definition]) => !normalized
        || `${word} ${definition}`.toLocaleLowerCase('fr').includes(normalized)),
    ]).filter(([, words]) => words.length);
  }, [query]);

  return (
    <section className="page-section lexicon-page">
      <p className="eyebrow">lexique</p>
      <h1 className="page-title">Le lexique</h1>
      <p className="page-lead">Les mots du charnier, et ce qu’ils veulent dire chez les vivants.</p>
      <label className="lexicon-search">
        <Icon name="search" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Chercher un mot : obole, râle, sceau…"
          aria-label="Filtrer le lexique"
        />
      </label>
      {filtered.length === 0 ? (
        <p className="empty-copy">Aucun terme ne correspond à cette recherche.</p>
      ) : (
        filtered.map(([chapter, words]) => (
          <section className="lexicon-chapter" key={chapter}>
            <h2 className="chapitre">{chapter}</h2>
            <dl className="lexique">
              {words.map(([word, definition]) => (
                <div key={word}>
                  <dt>{word}</dt>
                  <dd>{definition}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))
      )}
    </section>
  );
}
