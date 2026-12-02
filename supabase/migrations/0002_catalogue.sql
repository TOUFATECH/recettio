-- ==========================================================================
-- Recettio — catalogue de départ : ingrédients de référence et premières recettes (écrites pour Recettio).
-- Rejouable : on conflict do nothing. Les régimes et allergènes de chaque recette sont calculés
-- automatiquement à partir de ses ingrédients (fonction recalculer_regimes).
-- ==========================================================================

-- --------------------------------------------------------------------------
-- Ingrédients : slug, nom affiché, catégorie, allergènes, synonymes (dont noms locaux), basique, porc, animal
-- --------------------------------------------------------------------------
insert into public.ingredients (slug, nom, categorie, allergenes, synonymes, basique, porc, animal) values
  ('sel', 'Sel', 'epices', '{}', '{gros sel,fleur de sel}', true, false, 'non'),
  ('poivre', 'Poivre', 'epices', '{}', '{poivre noir,poivre moulu}', true, false, 'non'),
  ('huile', 'Huile', 'epicerie', '{}', '{huile vegetale,huile de tournesol,huile neutre}', true, false, 'non'),
  ('eau', 'Eau', 'epicerie', '{}', '{}', true, false, 'non'),
  ('huile-olive', 'Huile d''olive', 'epicerie', '{}', '{huile olive}', false, false, 'non'),
  ('ail', 'Ail', 'legumes', '{}', '{gousse d''ail,gousses d''ail}', false, false, 'non'),
  ('oignon', 'Oignon', 'legumes', '{}', '{oignons,oignon rouge,oignon blanc,oignon jaune}', false, false, 'non'),
  ('echalote', 'Échalote', 'legumes', '{}', '{echalotes}', false, false, 'non'),
  ('oignon-vert', 'Oignon vert', 'legumes', '{}', '{oignons nouveaux,oignon nouveau,cive,ciboule,oignons verts}', false, false, 'non'),
  ('tomate', 'Tomate', 'legumes', '{}', '{tomates,tomate cerise,tomates cerises}', false, false, 'non'),
  ('concentre-tomate', 'Concentré de tomate', 'epicerie', '{}', '{double concentre de tomate}', false, false, 'non'),
  ('poivron', 'Poivron', 'legumes', '{}', '{poivrons,poivron rouge,poivron vert,poivron jaune}', false, false, 'non'),
  ('piment', 'Piment', 'legumes', '{}', '{piments,piment rouge,piment oiseau,pilipili,pili pili}', false, false, 'non'),
  ('citron-vert', 'Citron vert', 'fruits', '{}', '{citrons verts,lime,limes}', false, false, 'non'),
  ('citron', 'Citron jaune', 'fruits', '{}', '{citron,citrons}', false, false, 'non'),
  ('combava', 'Combava', 'fruits', '{}', '{kaffir,citron combava}', false, false, 'non'),
  ('gingembre', 'Gingembre', 'epices', '{}', '{gingembre frais}', false, false, 'non'),
  ('curcuma', 'Curcuma', 'epices', '{}', '{safran des indes}', false, false, 'non'),
  ('curry', 'Curry en poudre', 'epices', '{}', '{curry,poudre de curry,massale,massala}', false, false, 'non'),
  ('pate-curry', 'Pâte de curry', 'epicerie', '{}', '{pate de curry rouge,pate de curry jaune}', false, false, 'non'),
  ('feuilles-curry', 'Feuilles de curry', 'epices', '{}', '{caloupile,kaloupile}', false, false, 'non'),
  ('cumin', 'Cumin', 'epices', '{}', '{cumin moulu}', false, false, 'non'),
  ('paprika', 'Paprika', 'epices', '{}', '{paprika doux}', false, false, 'non'),
  ('cannelle', 'Cannelle', 'epices', '{}', '{baton de cannelle}', false, false, 'non'),
  ('cardamome', 'Cardamome', 'epices', '{}', '{}', false, false, 'non'),
  ('clou-girofle', 'Clous de girofle', 'epices', '{}', '{clou de girofle,girofle}', false, false, 'non'),
  ('thym', 'Thym', 'herbes', '{}', '{}', false, false, 'non'),
  ('laurier', 'Laurier', 'herbes', '{}', '{feuille de laurier}', false, false, 'non'),
  ('coriandre', 'Coriandre', 'herbes', '{}', '{coriandre fraiche}', false, false, 'non'),
  ('persil', 'Persil', 'herbes', '{}', '{}', false, false, 'non'),
  ('basilic', 'Basilic', 'herbes', '{}', '{}', false, false, 'non'),
  ('lait-coco', 'Lait de coco', 'epicerie', '{}', '{creme de coco}', false, false, 'non'),
  ('noix-coco', 'Noix de coco', 'fruits', '{}', '{coco,noix de coco rapee}', false, false, 'non'),
  ('poulet', 'Poulet', 'viandes', '{}', '{blanc de poulet,filet de poulet,cuisses de poulet,cuisse de poulet,ailes de poulet}', false, false, 'viande'),
  ('boeuf', 'Bœuf', 'viandes', '{}', '{viande de boeuf,steak,boeuf hache,viande hachee}', false, false, 'viande'),
  ('agneau', 'Agneau', 'viandes', '{}', '{mouton,cabri}', false, false, 'viande'),
  ('porc', 'Porc', 'viandes', '{}', '{lardons,jambon,saucisse de porc,bacon}', false, true, 'viande'),
  ('thon', 'Thon', 'poissons', '{poisson}', '{thon frais,thon rouge,steak de thon}', false, false, 'poisson'),
  ('poisson', 'Poisson blanc', 'poissons', '{poisson}', '{poisson,filet de poisson,capitaine,merou,dorade,vivaneau}', false, false, 'poisson'),
  ('crevettes', 'Crevettes', 'poissons', '{crustaces}', '{crevette,camarons}', false, false, 'poisson'),
  ('oeuf', 'Œufs', 'cremerie', '{oeuf}', '{oeuf,oeufs,œuf}', false, false, 'oeuf-lait'),
  ('lait', 'Lait', 'cremerie', '{lait}', '{lait de vache,lait demi-ecreme}', false, false, 'oeuf-lait'),
  ('beurre', 'Beurre', 'cremerie', '{lait}', '{beurre doux}', false, false, 'oeuf-lait'),
  ('creme', 'Crème fraîche', 'cremerie', '{lait}', '{creme,creme liquide}', false, false, 'oeuf-lait'),
  ('fromage', 'Fromage', 'cremerie', '{lait}', '{emmental,parmesan,fromage rape,gruyere,mozzarella}', false, false, 'oeuf-lait'),
  ('yaourt', 'Yaourt', 'cremerie', '{lait}', '{yaourt nature}', false, false, 'oeuf-lait'),
  ('riz', 'Riz', 'feculents', '{}', '{riz basmati,riz blanc,riz long,riz thai}', false, false, 'non'),
  ('pates', 'Pâtes', 'feculents', '{gluten}', '{spaghetti,penne,tagliatelles,macaronis}', false, false, 'non'),
  ('farine', 'Farine de blé', 'epicerie', '{gluten}', '{farine,farine t45,farine t55}', false, false, 'non'),
  ('farine-riz', 'Farine de riz', 'epicerie', '{}', '{}', false, false, 'non'),
  ('pain', 'Pain', 'feculents', '{gluten}', '{pain rassis,baguette,mkatra}', false, false, 'non'),
  ('levure', 'Levure chimique', 'epicerie', '{}', '{poudre a lever,levure sans gluten}', false, false, 'non'),
  ('sucre', 'Sucre', 'epicerie', '{}', '{sucre en poudre,sucre roux,cassonade}', false, false, 'non'),
  ('chocolat', 'Chocolat noir', 'epicerie', '{soja}', '{chocolat,chocolat a patisser,chocolat noir 70}', false, false, 'non'),
  ('cacao', 'Cacao en poudre', 'epicerie', '{}', '{cacao,cacao non sucre}', false, false, 'non'),
  ('vanille', 'Vanille', 'epices', '{}', '{gousse de vanille,extrait de vanille}', false, false, 'non'),
  ('avocat', 'Avocat', 'fruits', '{}', '{avocats}', false, false, 'non'),
  ('banane', 'Banane', 'fruits', '{}', '{bananes}', false, false, 'non'),
  ('banane-verte', 'Banane verte', 'fruits', '{}', '{bananes vertes,banane a cuire,bananes a cuire,banane plantain}', false, false, 'non'),
  ('manioc', 'Manioc', 'legumes', '{}', '{cassave,racine de manioc}', false, false, 'non'),
  ('feuilles-manioc', 'Feuilles de manioc', 'legumes', '{}', '{mataba,ravitoto,feuilles de manioc pilees}', false, false, 'non'),
  ('mangue', 'Mangue', 'fruits', '{}', '{mangues}', false, false, 'non'),
  ('pomme', 'Pomme', 'fruits', '{}', '{pommes}', false, false, 'non'),
  ('compote', 'Compote de pomme', 'epicerie', '{}', '{compote,compote sans sucre}', false, false, 'non'),
  ('pois-chiches', 'Pois chiches', 'feculents', '{}', '{pois chiche}', false, false, 'non'),
  ('lentilles', 'Lentilles', 'feculents', '{}', '{lentilles vertes,lentilles corail}', false, false, 'non'),
  ('haricots-rouges', 'Haricots rouges', 'feculents', '{}', '{haricots}', false, false, 'non'),
  ('petits-pois', 'Petits pois', 'legumes', '{}', '{petit pois,petits pois surgeles}', false, false, 'non'),
  ('carotte', 'Carotte', 'legumes', '{}', '{carottes}', false, false, 'non'),
  ('pomme-terre', 'Pomme de terre', 'legumes', '{}', '{pommes de terre,patate}', false, false, 'non'),
  ('patate-douce', 'Patate douce', 'legumes', '{}', '{patates douces}', false, false, 'non'),
  ('courgette', 'Courgette', 'legumes', '{}', '{courgettes}', false, false, 'non'),
  ('aubergine', 'Aubergine', 'legumes', '{}', '{aubergines,brede}', false, false, 'non'),
  ('epinards', 'Épinards', 'legumes', '{}', '{brede mafane,bredes}', false, false, 'non'),
  ('salade', 'Salade verte', 'legumes', '{}', '{laitue}', false, false, 'non'),
  ('concombre', 'Concombre', 'legumes', '{}', '{concombres}', false, false, 'non'),
  ('noisettes', 'Noisettes', 'epicerie', '{fruits-a-coque}', '{noisette}', false, false, 'non'),
  ('arachide', 'Cacahuètes', 'epicerie', '{arachide}', '{arachides,cacahuete,beurre de cacahuete}', false, false, 'non'),
  ('sauce-soja', 'Sauce soja', 'epicerie', '{gluten,soja}', '{soja,sauce soja salee}', false, false, 'non'),
  ('moutarde', 'Moutarde', 'epicerie', '{moutarde}', '{}', false, false, 'non'),
  ('vinaigre', 'Vinaigre', 'epicerie', '{sulfites}', '{vinaigre de vin,vinaigre de cidre}', false, false, 'non'),
  ('miel', 'Miel', 'epicerie', '{}', '{}', false, false, 'non')
on conflict (slug) do nothing;

-- --------------------------------------------------------------------------
-- Recettes du catalogue (source « recettio »). Une requête par recette :
-- la recette, puis ses ingrédients (rattachés au catalogue par leur nom).
-- --------------------------------------------------------------------------

-- 1. Curry de poulet au lait de coco
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('curry-poulet-coco', 'Curry de poulet au lait de coco',
    'Un curry doux et parfumé, prêt en 35 minutes, qui se marie avec un riz blanc.',
    '/recettes/recettio-curry-poulet-coco.webp', 'Inde', 'plat', 35, 'facile', 4,
    '[{"texte":"Coupez le poulet en morceaux, émincez l''oignon, hachez l''ail et râpez le gingembre."},
      {"texte":"Faites dorer l''oignon dans l''huile, puis ajoutez l''ail, le gingembre et le curry. Remuez 1 minute.","minuteur_s":60},
      {"texte":"Ajoutez le poulet et faites-le colorer sur toutes ses faces.","minuteur_s":300},
      {"texte":"Versez les tomates coupées et le lait de coco, salez, puis laissez mijoter à feu doux.","minuteur_s":1200},
      {"texte":"Pendant ce temps, faites cuire le riz. Servez le curry parsemé de coriandre."}]',
    '{}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Poulet', 600, 'g', false, 1), ('Lait de coco', 400, 'ml', false, 2), ('Oignon', 1, '', false, 3),
  ('Ail', 2, 'gousses', false, 4), ('Gingembre', 1, 'morceau', false, 5), ('Curry en poudre', 2, 'c. à soupe', false, 6),
  ('Tomate', 2, '', false, 7), ('Riz', 300, 'g', false, 8), ('Coriandre', 1, 'bouquet', true, 9),
  ('Huile', 2, 'c. à soupe', false, 10), ('Sel', null, '', false, 11)
) as v(nom, q, u, o, ord);

-- 2. Shakshuka aux poivrons
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('shakshuka-poivrons', 'Shakshuka aux poivrons',
    'Des œufs pochés dans une sauce tomate et poivron épicée : idéal pour finir des tomates bien mûres.',
    '/recettes/recettio-shakshuka-poivrons.webp', 'Maghreb', 'plat', 25, 'facile', 4,
    '[{"texte":"Émincez l''oignon et les poivrons, hachez l''ail."},
      {"texte":"Faites-les revenir dans l''huile d''olive jusqu''à ce qu''ils soient tendres.","minuteur_s":480},
      {"texte":"Ajoutez les tomates en dés, le cumin, le paprika et le piment. Salez, poivrez et laissez compoter.","minuteur_s":600},
      {"texte":"Creusez des puits dans la sauce, cassez-y les œufs, couvrez et laissez cuire jusqu''à ce que les blancs prennent.","minuteur_s":360},
      {"texte":"Parsemez de coriandre et servez dans la poêle, avec du pain si vous en avez."}]',
    '{}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Œufs', 5, '', false, 1), ('Tomate', 5, '', false, 2), ('Poivron', 2, '', false, 3), ('Oignon', 1, '', false, 4),
  ('Ail', 2, 'gousses', false, 5), ('Cumin', 1, 'c. à café', false, 6), ('Paprika', 1, 'c. à café', false, 7),
  ('Piment', 1, '', true, 8), ('Coriandre', 1, 'bouquet', true, 9), ('Huile d''olive', 3, 'c. à soupe', false, 10),
  ('Sel', null, '', false, 11), ('Poivre', null, '', false, 12)
) as v(nom, q, u, o, ord);

-- 3. Riz sauté au poulet
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('riz-saute-poulet', 'Riz sauté au poulet',
    'Le plat anti-gaspi par excellence : du riz de la veille, des œufs et des légumes saisis au wok.',
    '/recettes/recettio-riz-saute-poulet.webp', 'Chine', 'plat', 20, 'facile', 4,
    '[{"texte":"Coupez le poulet en dés, le poivron en petits morceaux et ciselez l''oignon vert."},
      {"texte":"Saisissez le poulet dans l''huile bien chaude, puis réservez-le.","minuteur_s":300},
      {"texte":"Faites sauter le poivron, l''ail et les petits pois.","minuteur_s":180},
      {"texte":"Poussez les légumes sur le côté, brouillez les œufs, puis ajoutez le riz froid et le poulet.","minuteur_s":240},
      {"texte":"Arrosez de sauce soja, mélangez bien et finissez avec l''oignon vert."}]',
    '{"Cuire le riz la veille (ou 2 h avant) et le laisser refroidir"}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Riz', 300, 'g', false, 1), ('Poulet', 300, 'g', false, 2), ('Œufs', 2, '', false, 3), ('Poivron', 1, '', false, 4),
  ('Petits pois', 100, 'g', false, 5), ('Oignon vert', 1, 'botte', false, 6), ('Sauce soja', 3, 'c. à soupe', false, 7),
  ('Ail', 1, 'gousse', false, 8), ('Huile', 2, 'c. à soupe', false, 9)
) as v(nom, q, u, o, ord);

-- 4. Fondant au chocolat
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('fondant-chocolat', 'Fondant au chocolat',
    'Un cœur coulant en 25 minutes, avec seulement cinq ingrédients.',
    '/recettes/recettio-fondant-chocolat.webp', 'France', 'dessert', 25, 'facile', 6,
    '[{"texte":"Préchauffez le four à 200 °C et beurrez des petits moules."},
      {"texte":"Faites fondre le chocolat et le beurre ensemble, à feu très doux ou au bain-marie.","minuteur_s":300},
      {"texte":"Fouettez les œufs avec le sucre, puis ajoutez le chocolat fondu, la farine et une pincée de sel."},
      {"texte":"Remplissez les moules et enfournez : le centre doit rester tremblant.","minuteur_s":600},
      {"texte":"Laissez tiédir 2 minutes avant de démouler.","minuteur_s":120}]',
    '{}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Chocolat noir', 200, 'g', false, 1), ('Beurre', 120, 'g', false, 2), ('Sucre', 100, 'g', false, 3),
  ('Œufs', 4, '', false, 4), ('Farine de blé', 40, 'g', false, 5), ('Sel', null, '', false, 6)
) as v(nom, q, u, o, ord);

-- 5. Gâteau au chocolat et avocat (sans œufs, sans gluten)
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('gateau-chocolat-avocat', 'Gâteau au chocolat et avocat',
    'Moelleux et sans œufs : l''avocat remplace les œufs et le beurre, la farine de riz remplace le blé.',
    '/recettes/recettio-gateau-chocolat-avocat.webp', 'Monde', 'dessert', 50, 'facile', 8,
    '[{"texte":"Préchauffez le four à 180 °C et chemisez un moule de papier cuisson."},
      {"texte":"Faites fondre le chocolat. Mixez la chair des avocats avec le sucre et le lait de coco jusqu''à obtenir une crème lisse."},
      {"texte":"Ajoutez le chocolat fondu, puis la farine de riz, le cacao, la levure et le sel. Mélangez sans trop travailler."},
      {"texte":"Versez dans le moule et faites cuire. Une lame doit ressortir presque sèche.","minuteur_s":2100},
      {"texte":"Laissez refroidir complètement avant de démouler : le gâteau se tient en refroidissant.","minuteur_s":1800}]',
    '{}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Avocat', 2, '', false, 1), ('Chocolat noir', 150, 'g', false, 2), ('Farine de riz', 150, 'g', false, 3),
  ('Sucre', 120, 'g', false, 4), ('Cacao en poudre', 30, 'g', false, 5), ('Levure chimique', 1, 'sachet', false, 6),
  ('Lait de coco', 150, 'ml', false, 7), ('Sel', null, '', false, 8)
) as v(nom, q, u, o, ord);

-- 6. Brownies aux pois chiches
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('brownies-pois-chiches', 'Brownies aux pois chiches',
    'Fondants, sans farine et riches en protéines : personne ne devine les pois chiches.',
    '/recettes/recettio-brownies-pois-chiches.webp', 'États-Unis', 'dessert', 40, 'facile', 9,
    '[{"texte":"Préchauffez le four à 180 °C. Rincez et égouttez les pois chiches."},
      {"texte":"Faites fondre le chocolat. Mixez les pois chiches avec les œufs, le sucre, le cacao, la levure et le sel."},
      {"texte":"Ajoutez le chocolat fondu et, si vous en avez, les noisettes concassées."},
      {"texte":"Versez dans un moule carré et faites cuire.","minuteur_s":1500},
      {"texte":"Laissez refroidir puis coupez en carrés."}]',
    '{}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Pois chiches', 400, 'g', false, 1), ('Chocolat noir', 150, 'g', false, 2), ('Cacao en poudre', 30, 'g', false, 3),
  ('Sucre', 80, 'g', false, 4), ('Œufs', 2, '', false, 5), ('Levure chimique', 1, 'c. à café', false, 6),
  ('Noisettes', 50, 'g', true, 7), ('Sel', null, '', false, 8)
) as v(nom, q, u, o, ord);

-- 7. Arroz con pollo
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('arroz-con-pollo', 'Arroz con pollo',
    'Le riz au poulet d''Amérique latine, cuit dans une seule cocotte avec poivron et petits pois.',
    '/recettes/recettio-arroz-con-pollo.webp', 'Amérique latine', 'plat', 45, 'moyen', 4,
    '[{"texte":"Salez les morceaux de poulet et faites-les dorer dans l''huile, puis réservez.","minuteur_s":480},
      {"texte":"Dans la même cocotte, faites revenir l''oignon, l''ail et le poivron.","minuteur_s":300},
      {"texte":"Ajoutez les tomates, le curcuma et le riz. Remuez pour bien enrober les grains.","minuteur_s":120},
      {"texte":"Versez l''eau chaude, replacez le poulet, couvrez et laissez cuire à feu doux.","minuteur_s":1200},
      {"texte":"Ajoutez les petits pois, couvrez encore 5 minutes et servez avec la coriandre.","minuteur_s":300}]',
    '{}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Poulet', 800, 'g', false, 1), ('Riz', 300, 'g', false, 2), ('Poivron', 1, '', false, 3), ('Oignon', 1, '', false, 4),
  ('Ail', 2, 'gousses', false, 5), ('Tomate', 2, '', false, 6), ('Petits pois', 150, 'g', false, 7),
  ('Curcuma', 1, 'c. à café', false, 8), ('Eau', 700, 'ml', false, 9), ('Coriandre', 1, 'bouquet', true, 10),
  ('Huile', 2, 'c. à soupe', false, 11), ('Sel', null, '', false, 12)
) as v(nom, q, u, o, ord);

-- 8. Poisson coco et bananes vertes (Mayotte)
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('poisson-coco-bananes-vertes', 'Poisson coco et bananes vertes',
    'Un classique de Mayotte : le poisson mijote dans le lait de coco, servi avec des bananes vertes et du manioc.',
    '/recettes/recettio-poisson-coco-bananes-vertes.webp', 'Mayotte', 'plat', 45, 'facile', 4,
    '[{"texte":"Épluchez les bananes vertes (et le manioc si vous en avez) et faites-les cuire à l''eau salée.","minuteur_s":1500},
      {"texte":"Pendant ce temps, faites revenir l''oignon, l''ail et le curcuma dans l''huile.","minuteur_s":240},
      {"texte":"Ajoutez les tomates, puis le lait de coco. Portez à frémissement.","minuteur_s":300},
      {"texte":"Déposez les morceaux de poisson, couvrez et laissez cuire doucement sans remuer.","minuteur_s":600},
      {"texte":"Arrosez de jus de citron vert, ajoutez le piment selon votre goût et servez avec les bananes."}]',
    '{}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Poisson blanc', 800, 'g', false, 1), ('Lait de coco', 400, 'ml', false, 2), ('Banane verte', 6, '', false, 3),
  ('Manioc', 500, 'g', true, 4), ('Oignon', 1, '', false, 5), ('Tomate', 2, '', false, 6), ('Ail', 2, 'gousses', false, 7),
  ('Citron vert', 1, '', false, 8), ('Curcuma', 1, 'c. à café', false, 9), ('Piment', 1, '', true, 10),
  ('Huile', 2, 'c. à soupe', false, 11), ('Sel', null, '', false, 12)
) as v(nom, q, u, o, ord);

-- 9. Thon grillé au rougail tomate
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('thon-grille-rougail', 'Thon grillé au rougail tomate',
    'Du thon frais saisi rapidement, avec un rougail de tomates pimenté et du riz blanc.',
    '/recettes/recettio-thon-grille-rougail.webp', 'Océan Indien', 'plat', 20, 'facile', 4,
    '[{"texte":"Faites cuire le riz.","minuteur_s":900},
      {"texte":"Rougail : coupez les tomates en petits dés, hachez finement l''oignon, le piment et le gingembre. Mélangez avec le jus du citron vert et une pincée de sel."},
      {"texte":"Huilez et salez les pavés de thon, puis saisissez-les dans une poêle très chaude, 1 à 2 minutes par face.","minuteur_s":180},
      {"texte":"Tranchez le thon et servez avec le rougail, le riz et un peu de coriandre."}]',
    '{}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Thon', 600, 'g', false, 1), ('Tomate', 4, '', false, 2), ('Oignon', 1, '', false, 3), ('Piment', 1, '', false, 4),
  ('Gingembre', 1, 'morceau', false, 5), ('Citron vert', 1, '', false, 6), ('Riz', 300, 'g', false, 7),
  ('Coriandre', 1, 'bouquet', true, 8), ('Huile', 1, 'c. à soupe', false, 9), ('Sel', null, '', false, 10)
) as v(nom, q, u, o, ord);

-- 10. Curry de poisson façon Kerala
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('curry-poisson-kerala', 'Curry de poisson façon Kerala',
    'Un curry du sud de l''Inde au lait de coco, parfumé aux feuilles de curry.',
    '/recettes/recettio-curry-poisson-kerala.webp', 'Inde', 'plat', 35, 'moyen', 4,
    '[{"texte":"Frottez le poisson avec le curcuma, le sel et le jus de citron vert, puis laissez mariner.","minuteur_s":900},
      {"texte":"Faites revenir l''oignon, l''ail, le gingembre et les feuilles de curry dans l''huile.","minuteur_s":300},
      {"texte":"Ajoutez la pâte de curry et les tomates, puis le lait de coco.","minuteur_s":300},
      {"texte":"Déposez le poisson et laissez cuire à petit feu.","minuteur_s":600},
      {"texte":"Servez avec du riz blanc."}]',
    '{"Mariner le poisson 15 min","Cuire le riz"}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Poisson blanc', 700, 'g', false, 1), ('Lait de coco', 400, 'ml', false, 2), ('Pâte de curry', 2, 'c. à soupe', false, 3),
  ('Feuilles de curry', 1, 'botte', false, 4), ('Tomate', 2, '', false, 5), ('Oignon', 1, '', false, 6),
  ('Ail', 2, 'gousses', false, 7), ('Gingembre', 1, 'morceau', false, 8), ('Citron vert', 1, '', false, 9),
  ('Curcuma', 1, 'c. à café', false, 10), ('Riz', 300, 'g', false, 11), ('Huile', 2, 'c. à soupe', false, 12), ('Sel', null, '', false, 13)
) as v(nom, q, u, o, ord);

-- 11. Pilao aux épices de Mayotte
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('pilao-epices-mayotte', 'Pilao aux épices de Mayotte',
    'Le riz des grands jours : cuit avec la viande, la cannelle, la cardamome et le girofle.',
    '/recettes/recettio-pilao-epices-mayotte.webp', 'Mayotte', 'plat', 70, 'moyen', 6,
    '[{"texte":"Coupez la viande en morceaux et faites-la dorer dans l''huile avec les oignons émincés.","minuteur_s":600},
      {"texte":"Ajoutez l''ail, les tomates et toutes les épices. Couvrez d''eau et laissez mijoter jusqu''à ce que la viande soit tendre.","minuteur_s":2400},
      {"texte":"Rincez le riz, ajoutez-le dans la marmite avec le bouillon de cuisson (environ 1,5 fois son volume)."},
      {"texte":"Couvrez et laissez cuire à feu très doux sans soulever le couvercle.","minuteur_s":1200},
      {"texte":"Égrainez à la fourchette et servez."}]',
    '{}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Riz', 500, 'g', false, 1), ('Bœuf', 600, 'g', false, 2), ('Oignon', 2, '', false, 3), ('Ail', 3, 'gousses', false, 4),
  ('Tomate', 2, '', false, 5), ('Cannelle', 1, 'bâton', false, 6), ('Cardamome', 4, 'gousses', false, 7),
  ('Clous de girofle', 4, '', false, 8), ('Cumin', 1, 'c. à café', false, 9), ('Huile', 3, 'c. à soupe', false, 10),
  ('Sel', null, '', false, 11), ('Poivre', null, '', false, 12)
) as v(nom, q, u, o, ord);

-- 12. Poisson grillé au combava
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('poisson-grille-combava', 'Poisson grillé au combava',
    'Un poisson entier mariné au zeste de combava et au citron vert, grillé au barbecue ou à la poêle.',
    '/recettes/recettio-poisson-grille-combava.webp', 'Mayotte', 'plat', 30, 'facile', 4,
    '[{"texte":"Râpez le zeste du combava, pressez les citrons verts et hachez l''ail. Mélangez avec l''huile, le sel et le poivre."},
      {"texte":"Entaillez le poisson et badigeonnez-le de marinade, dedans et dessus.","minuteur_s":900},
      {"texte":"Faites griller le poisson à feu vif, 6 à 8 minutes par face selon sa taille.","minuteur_s":840},
      {"texte":"Servez avec les tomates en quartiers et le piment à part."}]',
    '{"Mariner le poisson 15 min"}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Poisson blanc', 1, 'kg', false, 1), ('Combava', 1, '', false, 2), ('Citron vert', 2, '', false, 3),
  ('Ail', 2, 'gousses', false, 4), ('Tomate', 2, '', false, 5), ('Piment', 1, '', true, 6),
  ('Huile', 3, 'c. à soupe', false, 7), ('Sel', null, '', false, 8), ('Poivre', null, '', false, 9)
) as v(nom, q, u, o, ord);

-- 13. Cari de poisson au lait de coco
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('cari-poisson-coco', 'Cari de poisson au lait de coco',
    'Le cari de l''océan Indien : tomates, thym, curcuma et lait de coco, à servir avec du riz.',
    '/recettes/recettio-cari-poisson-coco.webp', 'Mayotte', 'plat', 40, 'facile', 4,
    '[{"texte":"Faites revenir l''oignon dans l''huile, puis ajoutez l''ail, le gingembre et le curcuma.","minuteur_s":300},
      {"texte":"Ajoutez les tomates et le thym, laissez compoter.","minuteur_s":600},
      {"texte":"Versez le lait de coco et déposez les morceaux de poisson. Salez.","minuteur_s":720},
      {"texte":"Servez avec le riz et le piment à part."}]',
    '{"Cuire le riz"}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Poisson blanc', 800, 'g', false, 1), ('Lait de coco', 400, 'ml', false, 2), ('Tomate', 3, '', false, 3),
  ('Oignon', 1, '', false, 4), ('Ail', 2, 'gousses', false, 5), ('Gingembre', 1, 'morceau', false, 6),
  ('Curcuma', 1, 'c. à café', false, 7), ('Thym', 2, 'branches', false, 8), ('Piment', 1, '', true, 9),
  ('Riz', 300, 'g', false, 10), ('Huile', 2, 'c. à soupe', false, 11), ('Sel', null, '', false, 12)
) as v(nom, q, u, o, ord);

-- 14. Mataba (feuilles de manioc au coco) — sans photo pour l'instant
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('mataba-feuilles-manioc-coco', 'Mataba (feuilles de manioc au coco)',
    'Les feuilles de manioc pilées, longuement mijotées au lait de coco : le plat emblématique de Mayotte.',
    null, 'Mayotte', 'plat', 90, 'moyen', 6,
    '[{"texte":"Si les feuilles ne sont pas déjà pilées, pilez-les ou mixez-les finement."},
      {"texte":"Faites-les cuire dans une grande marmite d''eau salée avec l''oignon et l''ail.","minuteur_s":2700},
      {"texte":"Ajoutez le lait de coco et laissez mijoter à feu doux en remuant de temps en temps.","minuteur_s":1800},
      {"texte":"Ajoutez le poisson émietté si vous en avez, rectifiez le sel et servez avec des bananes vertes ou du riz."}]',
    '{}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Feuilles de manioc', 1, 'kg', false, 1), ('Lait de coco', 800, 'ml', false, 2), ('Oignon', 1, '', false, 3),
  ('Ail', 2, 'gousses', false, 4), ('Poisson blanc', 300, 'g', true, 5), ('Banane verte', 6, '', true, 6),
  ('Eau', 1, 'l', false, 7), ('Sel', null, '', false, 8)
) as v(nom, q, u, o, ord);

-- 15. Omelette aux légumes — sans photo pour l'instant
with r as (
  insert into public.recettes (slug, titre, description, image_url, origine, categorie, temps_min, difficulte, portions, etapes, a_preparer, source)
  values ('omelette-legumes', 'Omelette aux légumes du frigo',
    'La recette « fond de frigo » : des œufs et ce qu''il reste comme légumes, prête en 15 minutes.',
    null, 'France', 'plat', 15, 'facile', 2,
    '[{"texte":"Coupez les légumes en petits dés (tomate, poivron, oignon, courgette…)."},
      {"texte":"Faites-les revenir dans l''huile.","minuteur_s":300},
      {"texte":"Battez les œufs avec le sel et le poivre, versez sur les légumes et laissez prendre à feu moyen.","minuteur_s":240},
      {"texte":"Ajoutez le fromage, pliez l''omelette et servez."}]',
    '{}', 'recettio')
  on conflict (slug) do nothing returning id
)
insert into public.recette_ingredients (recette_id, nom, quantite, unite, optionnel, ordre)
select r.id, v.nom, v.q, v.u, v.o, v.ord from r, (values
  ('Œufs', 4, '', false, 1), ('Tomate', 1, '', false, 2), ('Poivron', 1, '', true, 3), ('Oignon', 1, '', false, 4),
  ('Courgette', 1, '', true, 5), ('Fromage', 50, 'g', true, 6), ('Huile', 1, 'c. à soupe', false, 7),
  ('Sel', null, '', false, 8), ('Poivre', null, '', false, 9)
) as v(nom, q, u, o, ord);
