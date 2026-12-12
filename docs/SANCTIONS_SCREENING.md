# Filtrage des listes de sanctions — conception (préparée, non activée)

_Signé Taktak, 2026-12-11. Migration **non appliquée**
`20261212010000_sanctions_screening.sql`. Rien n'est contracté, chargé,
déposé ni envoyé. Dossier juridique : `docs/COMPLIANCE_PACKETS_2026-12-11.md` §2._

## Principes

1. **Serveur seulement.** Listes et résultats ne sont jamais écrits par le
   navigateur ; les entrées de listes ne sont jamais lisibles par un client.
   Lecture des versions et des résultats : admins seulement.
2. **Noms seulement, jamais le pays ni la nationalité.** Le sujet est filtré
   sur son nom légal KYC (utilisateur) ou sur le nom commercial, la raison
   sociale et le nom légal du propriétaire (commerçant). Un commerçant situé
   à Cuba n'est pas signalé pour cette raison (test T12-e).
3. **Une correspondance bloque toujours.** Tant que le dernier résultat d'un
   sujet est « correspondance possible » ou « confirmée », aucune approbation
   KYC ou commerçant ne passe, quel que soit le réglage.
4. **Exigence de filtrage activable.** `sanctions_screening_required`
   (défaut `false`) : quand Matt l'active, chaque approbation exige un
   résultat « clear » de moins de 90 jours contre une liste active.
5. **Garde-fou de l'Arrêté de 1992** (mesures extraterritoriales étrangères,
   États-Unis) : une liste étrangère (`is_foreign`, ex. OFAC) ne peut être
   chargée que si `sanctions_foreign_lists_counsel_approved = true`, à poser
   seulement sur avis juridique écrit.
6. **Revue humaine tracée.** `review_sanctions_screening` (admin) : faux
   positif → nouveau résultat « clear » ; confirmé → « confirmed_match ».
   Note obligatoire, journal d'audit admin.

## Correspondance

Nom identique après normalisation (minuscules, accents retirés, ponctuation
et tirets → espaces), **ou** tous les mots (≥ 2) d'un nom listé présents dans
le nom filtré, dans n'importe quel ordre. C'est volontairement large :
les faux positifs passent en revue humaine ; aucun refus automatique
silencieux. Pas d'appariement approximatif (fautes de frappe) dans cette
version : à ajouter avec le fournisseur retenu.

## Chargement d'une liste (futur, hors ligne)

Par `service_role` seulement : une ligne `sanctions_list_versions` (source,
libellé, date de publication, **empreinte SHA-256 du fichier officiel**),
puis les entrées. Aucun appel réseau dans la base. Activer la version, puis
relancer `screen_subject` sur les utilisateurs et commerçants existants.

## Portes avant activation

- Avis juridique (listes à utiliser ; traitement de l'Arrêté de 1992 ;
  conservation des résultats).
- Fournisseur ou fichier officiel retenu, importeur relu.
- Liste chargée, sujets existants filtrés, puis `sanctions_screening_required = true`.

## Tests (banc PostgreSQL, T12)

Normalisation ; pas de filtrage sans liste ; liste étrangère refusée sans
avis ; client : ni filtrage, ni lecture des entrées, ni faux « clear » ;
correspondance détectée malgré accents, tiret et ordre ; commerçant à Cuba
« clear » ; approbation bloquée sur correspondance (réglage désactivé) ;
revue sans note refusée ; faux positif → approbation ; confirmé → bloqué ;
réglage actif → approbation exige un « clear » ; liste étrangère chargeable
après avis. **Preuves négatives** : sans le garde-fou de 1992, ou sans le
blocage sur correspondance, T12 échoue.

— Taktak
