// Carte Food Night — reprise du flyer
// ⚠️ Les prix des MENUS et SUPPLÉMENTS ne sont pas sur le flyer : valeurs par défaut à ajuster ici.
const DRINKS = ["Coca-Cola", "Coca-Cola Zéro", "Pepsi Zéro", "Oasis Tropical", "Oasis Pomme Cassis", "7up", "Orangina", "Ice Tea", "Hawaï", "Perrier"];
const MENU_PRICE = 3;          // + frites + canette
const BURGER_SUPP = [
  { name: "Cheddar", price: 1 }, { name: "Bacon", price: 1 }, { name: "Steak en plus", price: 2 },
  { name: "Chèvre", price: 1 }, { name: "Oignons crispy", price: 0.5 }, { name: "Galette de pomme de terre", price: 1 }
];
const PIZZA_SUPP = [
  { name: "Mozzarella", price: 1 }, { name: "Chèvre", price: 1 }, { name: "Cheddar", price: 1 }, { name: "Olives", price: 0.5 },
  { name: "Champignons", price: 0.5 }, { name: "Poulet", price: 1.5 }, { name: "Bœuf haché", price: 1.5 }, { name: "Jambon de dinde", price: 1 }
];
const SAUCES = ["Ketchup", "Mayonnaise", "Algérienne", "Samouraï", "Barbecue", "Biggy", "Blanche"];

function burgerGroups(item) {
  const g = [
    { id: "formule", label: "Formule", type: "one", choices: [
      { name: "Seul", price: 0, hide: true },
      { name: "Menu", note: "frites + boisson", price: MENU_PRICE }
    ]},
    { id: "boisson", label: "Boisson du menu", type: "one", showIf: ["formule", "Menu"], choices: DRINKS }
  ];
  if (item.spicy) g.push({ id: "epice", label: "Épicé ?", type: "one", choices: [{ name: "Non épicé", hide: true }, { name: "Épicé" }] });
  g.push({ id: "supp", label: "Suppléments", type: "many", choices: BURGER_SUPP });
  g.push({ id: "retirer", label: "Sans…", type: "many", choices: ["Sans oignons", "Sans cornichons", "Sans salade", "Sans sauce"] });
  return g;
}
const pizzaGroups = () => [
  { id: "supp", label: "Suppléments", type: "many", choices: PIZZA_SUPP },
  { id: "retirer", label: "Sans…", type: "many", choices: ["Sans oignons", "Sans origan"] }
];
const sideGroups = () => [
  { id: "formule", label: "Formule", type: "one", choices: [
    { name: "Seul", price: 0, hide: true },
    { name: "Menu", note: "frites + boisson", price: MENU_PRICE }
  ]},
  { id: "boisson", label: "Boisson du menu", type: "one", showIf: ["formule", "Menu"], choices: DRINKS },
  { id: "sauce", label: "Sauce (offerte)", type: "one", choices: [{ name: "Sans sauce", hide: true }, ...SAUCES] }
];

window.FN = {
  phone: "0776209028",
  phoneIntl: "33776209028",
  phoneDisplay: "07 76 20 90 28",
  minOrder: 0,
  zones: ["Orgeval", "Poissy", "Villennes-sur-Seine", "Médan", "Vernouillet", "Verneuil-sur-Seine", "Triel-sur-Seine", "Chanteloup-les-Vignes", "Carrières-sous-Poissy", "Les Mureaux"],
  // 0 = dimanche … 6 = samedi ; heures de fin > 24 = après minuit
  hours: {
    0: [19, 26.5], 1: null, 2: [19, 26.5], 3: [19, 26.5], 4: [19, 26.5], 5: [19, 28], 6: [19, 28]
  },
  categories: [
    { id: "burgers", name: "Burgers", icon: "🍔", items: [
      { id: "b1", name: "Cheese Burger", price: 5, desc: "Steak haché du boucher, cheddar, oignons, cornichons, ketchup, moutarde" },
      { id: "b2", name: "Double Cheese", price: 6, desc: "2 steaks hachés du boucher, double cheddar, oignons, cornichons, ketchup, moutarde" },
      { id: "b3", name: "Big Mac", price: 7, desc: "2 steaks hachés du boucher, double cheddar, salade, oignons, cornichons, sauce Biggy" },
      { id: "b4", name: "Chicken Burger", price: 7, desc: "Escalope de poulet panée, cheddar, mayonnaise", spicy: true },
      { id: "b5", name: "Chicken Tower", price: 8, desc: "Escalope de poulet panée, galette de pomme de terre, salade, mayonnaise", spicy: true },
      { id: "b6", name: "BBQ", price: 8, desc: "2 steaks du boucher, double cheddar, bacon, oignons crispy, cornichons, sauce BBQ" },
      { id: "b7", name: "Food Night", price: 9, desc: "Steak haché du boucher, escalope de poulet panée, jambon de dinde, chèvre, oignons, sauce yoyo", star: true }
    ]},
    { id: "pizzas", name: "Pizzas", icon: "🍕", items: [
      { id: "p1", name: "Margarita", price: 11, desc: "Tomate, mozzarella, origan" },
      { id: "p2", name: "Jambon Fromage", price: 12, desc: "Tomate, mozzarella, jambon, origan" },
      { id: "p3", name: "4 Fromages", price: 12, desc: "Tomate, mozzarella, emmental, chèvre, roquefort, origan" },
      { id: "p4", name: "Burger", price: 13, desc: "Tomate, mozzarella, bœuf, cheddar, oignons, cornichons, origan" },
      { id: "p5", name: "Norvégienne", price: 13, desc: "Crème fraîche, mozzarella, saumon, oignons, origan" },
      { id: "p6", name: "Curry", price: 13, desc: "Crème fraîche, mozzarella, poulet curry, chèvre, origan" },
      { id: "p7", name: "La Mielleuse", price: 12, desc: "Crème fraîche, chèvre, miel, origan" }
    ]},
    { id: "plats", name: "Plats", icon: "🍝", items: [
      { id: "m1", name: "Pâtes au Saumon", price: 10 },
      { id: "m2", name: "Pâtes Poulet Curry", price: 10 },
      { id: "m3", name: "Lasagnes", price: 11 },
      { id: "m4", name: "Tasty Crousty", price: 10 }
    ]},
    { id: "petites", name: "Petites faims", icon: "🍟", items: [
      { id: "s1", name: "5 Tenders", price: 6, side: true },
      { id: "s2", name: "8 Nuggets", price: 6, side: true },
      { id: "s3", name: "Frites", price: 2.5 }
    ]},
    { id: "boissons", name: "Boissons", icon: "🥤", items: [
      { id: "d1", name: "Eau", price: 1 },
      { id: "d2", name: "Canette 33 cl", price: 1.5, desc: "Coca, Pepsi, Oasis, Orangina, Ice Tea…", groups: [{ id: "boisson", label: "Quelle boisson ?", type: "one", choices: DRINKS }] }
    ]},
    { id: "desserts", name: "Dessert", icon: "🍰", items: [
      { id: "t1", name: "Tiramisu Kreamy's", price: 3.5 }
    ]}
  ]
};

// Attache les choix à chaque produit
FN.categories.forEach(c => c.items.forEach(i => {
  if (c.id === "burgers") i.groups = burgerGroups(i);
  if (c.id === "pizzas") i.groups = pizzaGroups();
  if (i.side) i.groups = sideGroups();
}));
