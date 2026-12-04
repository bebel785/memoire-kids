// Carte Food Night — reprise du flyer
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
      { id: "b4", name: "Chicken Burger", price: 7, desc: "Escalope de poulet panée, cheddar, mayonnaise", options: { label: "Épicé ?", choices: ["Non épicé", "Épicé"] } },
      { id: "b5", name: "Chicken Tower", price: 8, desc: "Escalope de poulet panée, galette de pomme de terre, salade, mayonnaise", options: { label: "Épicé ?", choices: ["Non épicé", "Épicé"] } },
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
      { id: "s1", name: "5 Tenders", price: 6 },
      { id: "s2", name: "8 Nuggets", price: 6 },
      { id: "s3", name: "Frites", price: 2.5 }
    ]},
    { id: "boissons", name: "Boissons", icon: "🥤", items: [
      { id: "d1", name: "Eau", price: 1 },
      { id: "d2", name: "Canette 33 cl", price: 1.5, desc: "Coca, Pepsi, Oasis, Orangina, Ice Tea…", options: { label: "Quelle boisson ?", choices: ["Coca-Cola", "Coca-Cola Zéro", "Pepsi Zéro", "Oasis Tropical", "Oasis Pomme Cassis", "7up", "Orangina", "Ice Tea", "Hawaï", "Perrier"] } }
    ]},
    { id: "desserts", name: "Dessert", icon: "🍰", items: [
      { id: "t1", name: "Tiramisu Kreamy's", price: 3.5 }
    ]}
  ]
};
