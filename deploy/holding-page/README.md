# Page d'attente canadatoken.ca — prête, NON publiée

_Signé Taktak, 2026-12-06._

## Pourquoi

Vérifié en direct le 2026-12-06 (≈ 13 h 15 HNE) :

- `canadatoken.ca` résout vers **209.145.49.63** (DNS Google), serveur **nginx/1.27.5**.
  Ce n'est pas le serveur Coolify de Food Hub (31.220.96.134).
- `https://canadatoken.ca/` → HTTP 200, page **« FairTrade Crypto »**, absente de ce dépôt.
- `https://canadatoken.ca/api/health` → **HTTP 404** : l'application de ce dépôt n'y est pas déployée.
- La page en ligne affiche des chiffres financiers **non vérifiés** pour un jeton
  qui n'existe pas en circulation publique : prix 0,87 $ (+5,2 %), capitalisation
  87,2 M$, volume 24 h 5,4 M$, 24 582 détenteurs, 1,2 M+ transactions,
  « 500+ marchands », staking « jusqu'à 12,5 % APY », bouton **« BUY NOW »**
  (carte, virement, PayPal, crypto), et un message de contournement des tarifs
  douaniers.
- C'est contraire à ADR-002 (crédit en circuit fermé, devnet seulement) et à
  toutes les portes réglementaires du projet. **Risque légal et réputationnel
  en ce moment même.**

## Ce que contient ce dossier

`index.html` : page statique autonome (aucun script, aucun traceur, aucune
ressource externe), aux couleurs de `BRAND.md`, bilingue, qui dit seulement ce
qui est vrai : service en préparation, aucune vente ni placement.

## Publication — décision de Matt requise (B-03)

Rien n'a été publié. Le serveur 209.145.49.63 n'est pas accessible depuis
cette session et son propriétaire n'est pas confirmé. Options pour Matt :

1. Remplacer le contenu servi par nginx sur 209.145.49.63 par `index.html`
   (le plus rapide pour retirer les chiffres trompeurs) ;
2. ou couper temporairement le site ;
3. ou repointer le DNS vers une cible approuvée — **jamais** vers l'application
   avant les portes PSP / légales / base Coolify.

Après publication, vérifier : `curl -sI https://canadatoken.ca/` et contrôler
que le texte « FairTrade » et les chiffres ont disparu.
