# Cahier des Charges de SenegaBuy - MVP
> Auteur : [Papa THIAM](https://www.linkedin.com/in/papathiam/)
## Projet : Plateforme d'importation Alibaba vers le Sénégal

### 1. Présentation du projet

L'objectif est de créer une application web et mobile permettant aux clients sénégalais de commander facilement des produits importés depuis Alibaba sans avoir à gérer eux-mêmes le fournisseur, le paiement international ou la logistique.

La plateforme joue le rôle d'intermédiaire entre :
- Le fournisseur Alibaba
- Le transitaire
- Le client final au Sénégal

---

## 2. Objectifs du projet

Permettre à un utilisateur de :
- Découvrir des produits sélectionnés sur Alibaba
- Commander en quelques clics
- Payer via Wave ou Orange Money
- Suivre sa commande
- Récupérer son colis dans un point relais

---

# 3. Fonctionnalités Client

## 3.1 Inscription simplifiée

### Création de compte

Champs obligatoires :
- Prénom
- Nom
- Numéro de téléphone

Champs facultatifs :
- Email

Authentification :
- OTP par SMS
- Connexion via numéro de téléphone

---

## 3.2 Catalogue Produits

Informations affichées :
- Photo du produit
- Nom du produit
- Description
- Prix final au Sénégal
- Délai estimé de livraison
- Disponibilité

Filtres :
- Accessoires femmes
- Sacs
- Bijoux
- Cosmétiques
- Vêtements
- Promotions

Recherche par mot-clé.

---

## 3.3 Fiche Produit

- Galerie photos
- Description détaillée
- Variantes (couleur, taille)
- Prix
- Délai de livraison
- Bouton Ajouter au panier

---

## 3.4 Panier

Fonctionnalités :
- Ajouter un produit
- Modifier quantité
- Supprimer un produit
- Calcul automatique du montant total

Affichage :
- Sous-total
- Frais de livraison
- Montant total

---

## 3.5 Paiement

### Wave
- Paiement par QR Code
- Paiement par numéro

### Orange Money
- Paiement par numéro

Statuts :
- En attente
- Payé
- Échec

Notification SMS après paiement.

---

## 3.6 Suivi de commande

Étapes visibles :
1. Commande validée
2. Achat chez le fournisseur
3. En préparation
4. Expédiée de Chine
5. Arrivée au Sénégal
6. Disponible au point relais
7. Retirée

---

## 3.7 Notifications

Par SMS et notification mobile :
- Commande validée
- Paiement confirmé
- Expédition
- Arrivée au Sénégal
- Disponible en point relais

---

## 3.8 Livraison

### Point relais

Le client choisit :
- Dakar
- Thiès
- Mbour
- Saint-Louis

Notification lorsque le colis est disponible.

---

# 4. Fonctionnalités Administrateur

## Tableau de bord

Visualisation :
- Nombre de commandes
- Chiffre d'affaires
- Produits populaires
- Clients actifs

## Gestion Produits

- Ajouter des produits Alibaba sélectionnés
- Modifier prix et description
- Gérer disponibilité
- Supprimer ou masquer un produit

## Gestion Commandes

Statuts :
- Commande validée
- En cours d'achat
- Expédiée
- Arrivée
- Disponible
- Livrée

## Gestion Clients

- Historique commandes
- Historique paiements
- Informations client

## Gestion des Points Relais

- Création des points relais
- Gestion des colis
- Gestion des responsables

---

# 5. Architecture Technique

## Frontend
- Flutter ou React Native (mobile)
- Next.js (web)

## Backend
- NestJS ou Laravel
- API REST sécurisée

## Base de données
- PostgreSQL

Tables principales :
- users
- products
- product_images
- categories
- carts
- orders
- order_items
- payments
- relay_points
- shipments
- notifications

---

# 6. Sécurité

- Authentification OTP
- Chiffrement des données sensibles
- Protection anti-fraude paiement
- Sauvegarde quotidienne

---

# 7. Modèle Économique

### Marge sur produit

Exemple :
- Achat Alibaba : 2 000 FCFA
- Transport : 500 FCFA
- Vente : 4 000 FCFA

Marge : 1 500 FCFA

### Frais de service
- 100 à 500 FCFA par commande

---

# 8. Roadmap MVP

## Phase 1
- Inscription
- Catalogue
- Panier
- Commande

## Phase 2
- Wave
- Orange Money
- Tableau de bord Admin

## Phase 3
- Tracking
- Notifications SMS
- Gestion points relais

---

# Vision V2

- Import automatique via API Alibaba
- Commande par lien Alibaba
- Livraison à domicile
- Programme revendeurs
- Achat groupé
- Application Android et iOS
- Recommandations intelligentes
