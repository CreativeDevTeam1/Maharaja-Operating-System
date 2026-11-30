export const MENU_CATEGORIES = [
  { id: "appetizers", labelAr: "مقبلات", labelEn: "Appetizers" },
  { id: "soup", labelAr: "شوربة", labelEn: "Soup" },
  { id: "daily-meals", labelAr: "وجبات اليوم", labelEn: "Daily meals" },
  { id: "basmati-rice", labelAr: "أرز بسمتي", labelEn: "Basmati rice" },
  { id: "vegetable-meals", labelAr: "وجبات الخضار", labelEn: "Vegetable meals" },
  { id: "fish-meals", labelAr: "وجبات السمك", labelEn: "Fish meals" },
  { id: "meat-meals", labelAr: "وجبات اللحم", labelEn: "Meat meals" },
  { id: "chicken-meals", labelAr: "وجبات الدجاج", labelEn: "Chicken meals" },
  { id: "indian-bread", labelAr: "خبز هندي", labelEn: "Indian bread" },
  { id: "dessert", labelAr: "حلويات", labelEn: "Dessert" },
  { id: "juices", labelAr: "عصائر", labelEn: "Juices" },
  { id: "yogurt", labelAr: "زبادي", labelEn: "Yogurt" },
] as const;

export type MenuCategoryId = (typeof MENU_CATEGORIES)[number]["id"];

export const SPICE_OPTIONS = [
  { id: "regular", label: "Regular" },
  { id: "spicy", label: "Spicy" },
  { id: "extra-spicy", label: "Extra Spicy" },
] as const;

export type SpiceOptionId = (typeof SPICE_OPTIONS)[number]["id"];

export type DishPhoto = {
  /** 300x300, for cards. */
  small: string;
  /** 600x600 where the site has one, else the 300x300. */
  large: string;
};

export type MenuDish = {
  id: string;
  category: MenuCategoryId;
  name: string;
  price: number;
  /** Short description in both site languages. */
  description?: { en: string; ar: string };
  image: DishPhoto;
  spiceOptions?: readonly (typeof SPICE_OPTIONS)[number][];
};

// Dishes, prices and photos come from the Maharaja site menu (maharaja-eg.com/menu).
const PHOTO_BASE = "https://maharaja-eg.com/wp-content/uploads/";

function photo(path: string, hasLarge = true): DishPhoto {
  const small = `${PHOTO_BASE}${path}-300x300.jpg`;
  return { small, large: hasLarge ? `${PHOTO_BASE}${path}-600x600.jpg` : small };
}
/** The dish whose photo stands for each category (home page tiles). */
const CATEGORY_COVER_DISH: Record<MenuCategoryId, string> = {
  appetizers: "chicken-samosa",
  soup: "tomato-soup",
  "daily-meals": "fix-meal-of-the-day",
  "basmati-rice": "chicken-biryani",
  "vegetable-meals": "palak-paneer",
  "fish-meals": "fish-tikka",
  "meat-meals": "lamb-korma",
  "chicken-meals": "butter-chicken",
  "indian-bread": "garlic-naan",
  dessert: "gajar-ka-halwa",
  juices: "mango-lassi",
  yogurt: "vegetable-raita",
};

export function categoryPhoto(categoryId: MenuCategoryId): DishPhoto | undefined {
  const coverId = CATEGORY_COVER_DISH[categoryId];
  const dish =
    MENU_DISHES.find((item) => item.id === coverId) ?? MENU_DISHES.find((item) => item.category === categoryId);
  return dish?.image;
}

export const MENU_DISHES: MenuDish[] = [
  {
    id: "chicken-papadam-roll",
    category: "appetizers",
    name: "Chicken Papadam Roll (4 Pieces)",
    price: 125,
    description: {
      en: "Spiced chicken rolled in crisp papadam and fried until golden.",
      ar: "دجاج متبّل ملفوف في بابادم مقرمش ومقلي لحد ما يدهّب.",
    },
    image: photo("2024/05/Chicken-Papad-roll-scaled-1"),
  },
  {
    id: "chicken-samosa",
    category: "appetizers",
    name: "Chicken Samosa (4 Pieces)",
    price: 125,
    description: {
      en: "Crisp pastry triangles filled with minced chicken, onion and warm spices.",
      ar: "مثلثات عجينة مقرمشة محشية فراخ مفرومة وبصل وتوابل.",
    },
    image: photo("2024/05/chicken-samosa-scaled-1"),
  },
  {
    id: "chicken-strips",
    category: "appetizers",
    name: "Chicken Strips (4 Pieces)",
    price: 150,
    description: {
      en: "Tender chicken strips in a crunchy spiced coating, served with a dip.",
      ar: "شرائح فراخ طرية بقشرة مقرمشة متبّلة، بتتقدم مع صوص.",
    },
    image: photo("2024/05/Chicken-Strips-scaled-1"),
  },
  {
    id: "chicken-wings",
    category: "appetizers",
    name: "Chicken Wings (4 Pieces)",
    price: 135,
    description: {
      en: "Chicken wings marinated in Indian spices and cooked until crisp.",
      ar: "أجنحة فراخ متتبّلة بتوابل هندي ومستوية لحد ما تقرمش.",
    },
    image: photo("2024/05/Chicken-Dips-scaled-1"),
  },
  {
    id: "karak-roll",
    category: "appetizers",
    name: "Karak Roll (4 Pieces)",
    price: 125,
    description: {
      en: "Crisp fried rolls with a spiced chicken filling.",
      ar: "رولات مقلية مقرمشة بحشوة فراخ متبّلة.",
    },
    image: photo("2024/05/Karak-Roll-chicken-scaled-1"),
  },
  {
    id: "masala-papad",
    category: "appetizers",
    name: "Masala Papad (1 Piece)",
    price: 60,
    description: {
      en: "Crisp papad topped with chopped onion, tomato, coriander and chaat masala.",
      ar: "باباد مقرمش عليه بصل وطماطم وكزبرة مفرومين وتشات ماسالا.",
    },
    image: photo("2024/05/Masala-papad-1-scaled-1", false),
  },
  {
    id: "vegetable-papadam-roll",
    category: "appetizers",
    name: "Vegetable Papadam Roll (4 Pieces)",
    price: 125,
    description: {
      en: "Spiced vegetables rolled in crisp papadam and fried until golden.",
      ar: "خضار متبّل ملفوف في بابادم مقرمش ومقلي لحد ما يدهّب.",
    },
    image: photo("2024/05/Papad-Roll-scaled-1"),
  },
  {
    id: "vegetable-samosa",
    category: "appetizers",
    name: "Vegetable Samosa (4 Pieces)",
    price: 115,
    description: {
      en: "Crisp pastry triangles filled with spiced potato and peas.",
      ar: "مثلثات عجينة مقرمشة محشية بطاطس وبسلة متبّلة.",
    },
    image: photo("2024/05/Vegetable-Samosa-scaled-1", false),
  },
  {
    id: "chicken-soup",
    category: "soup",
    name: "Chicken Soup",
    price: 145,
    description: {
      en: "A light chicken broth with tender chicken pieces and gentle spices.",
      ar: "شوربة فراخ خفيفة بقطع فراخ طرية وتوابل هادية.",
    },
    image: photo("2024/05/Chicken-soup-scaled-e1717194276981"),
  },
  {
    id: "dal-soup",
    category: "soup",
    name: "Dal Soup",
    price: 135,
    description: {
      en: "Smooth lentil soup tempered with cumin, garlic and turmeric.",
      ar: "شوربة عدس ناعمة متشوّحة بكمون وتوم وكركم.",
    },
    image: photo("2024/05/Dal-soup-scaled-e1717194197540"),
  },
  {
    id: "mushroom-soup",
    category: "soup",
    name: "Mushroom Soup",
    price: 145,
    description: {
      en: "Creamy mushroom soup with a hint of black pepper.",
      ar: "شوربة مشروم كريمي بلمسة فلفل أسود.",
    },
    image: photo("2024/05/Chicken-soup-scaled-e1717194276981"),
  },
  {
    id: "tomato-soup",
    category: "soup",
    name: "Tomato Soup",
    price: 135,
    description: {
      en: "Tomato soup simmered with ginger, garlic and mild Indian spices.",
      ar: "شوربة طماطم مطبوخة بالزنجبيل والتوم وتوابل هندي خفيفة.",
    },
    image: photo("2024/05/Tomato-soup-scaled-e1717194344807"),
  },
  {
    id: "fix-meal-of-the-day",
    category: "daily-meals",
    name: "Fix Meal of the Day (For 2 Persons)",
    price: 1600,
    description: {
      en: "The kitchen's set meal of the day for two. Ask the branch what's on today.",
      ar: "وجبة اليوم الثابتة لشخصين. اسأل الفرع عن أصناف النهارده.",
    },
    image: photo("2024/04/7afde5f0-1df2-4e0d-b72b-10584b68efa8", false),
  },
  {
    id: "chicken-biryani",
    category: "basmati-rice",
    name: "Chicken Biryani",
    price: 300,
    description: {
      en: "Basmati rice layered with spiced chicken, saffron and fried onions.",
      ar: "رز بسمتي طبقات مع فراخ متبّلة وزعفران وبصل مقرمش.",
    },
    image: photo("2024/05/Chicken-Byriani-scaled-1"),
  },
  {
    id: "kashmiri-pulao",
    category: "basmati-rice",
    name: "Kashmiri Pulao",
    price: 215,
    description: {
      en: "Fragrant basmati rice cooked with dried fruit, nuts and whole spices.",
      ar: "رز بسمتي معطّر مطبوخ بفواكه مجففة ومكسرات وتوابل صحيحة.",
    },
    image: photo("2024/05/Kashmiri-Pullao-scaled-1"),
  },
  {
    id: "lamb-biryani",
    category: "basmati-rice",
    name: "Lamb Biryani",
    price: 315,
    description: {
      en: "Basmati rice and spiced lamb, cooked with saffron.",
      ar: "رز بسمتي ولحم ضاني متبّل، مطبوخين بالزعفران.",
    },
    image: photo("2024/05/Lamb-Byriani-scaled-1"),
  },
  {
    id: "plain-rice",
    category: "basmati-rice",
    name: "Plain Rice",
    price: 110,
    description: {
      en: "Steamed basmati rice, the classic side for any curry.",
      ar: "رز بسمتي مطبوخ على البخار، أحسن جنب لأي كاري.",
    },
    image: photo("2024/04/plain-rice-scaled-1"),
  },
  {
    id: "prawn-biryani",
    category: "basmati-rice",
    name: "Prawn Biryani",
    price: 615,
    description: {
      en: "Basmati rice layered with spiced prawns, saffron and fresh herbs.",
      ar: "رز بسمتي طبقات مع جمبري متبّل وزعفران وأعشاب طازة.",
    },
    image: photo("2024/05/Prawn-Byriani-scaled-1"),
  },
  {
    id: "vegetable-biryani",
    category: "basmati-rice",
    name: "Vegetable Biryani",
    price: 200,
    description: {
      en: "Basmati rice layered with spiced seasonal vegetables and saffron.",
      ar: "رز بسمتي طبقات مع خضار موسمي متبّل وزعفران.",
    },
    image: photo("2024/05/Vegetable-Byriani-scaled-1"),
  },
  {
    id: "achari-aloo",
    category: "vegetable-meals",
    name: "Achari Aloo",
    price: 265,
    description: {
      en: "Potatoes cooked with tangy pickling spices: fennel, mustard and nigella.",
      ar: "بطاطس مطبوخة بتوابل المخلل: شمر وخردل وحبة البركة.",
    },
    image: photo("2024/04/achari-alo-scaled-1"),
  },
  {
    id: "aloo-gobhi",
    category: "vegetable-meals",
    name: "Aloo Gobhi",
    price: 265,
    description: {
      en: "Potato and cauliflower cooked dry with cumin, turmeric and ginger.",
      ar: "بطاطس وقرنبيط مطبوخين ناشفين بالكمون والكركم والزنجبيل.",
    },
    image: photo("2024/04/alo-gobhi-scaled-1"),
  },
  {
    id: "bhindi-kutri",
    category: "vegetable-meals",
    name: "Bhindi Kutri",
    price: 265,
    description: {
      en: "Okra cut into strips and fried crisp with spices.",
      ar: "بامية مقطعة شرائح ومقلية مقرمشة بالتوابل.",
    },
    image: photo("2024/04/bhindi-kutri-scaled-1"),
  },
  {
    id: "dal-maharaja-black",
    category: "vegetable-meals",
    name: "Dal Maharaja (Black)",
    price: 290,
    description: {
      en: "Black lentils slow-cooked overnight with butter and cream.",
      ar: "عدس أسود مطبوخ على نار هادية طول الليل بالزبدة والكريمة.",
    },
    image: photo("2024/04/dal-maharaja-black-scaled-1"),
  },
  {
    id: "dal-maharaja-yellow",
    category: "vegetable-meals",
    name: "Dal Maharaja (Yellow)",
    price: 240,
    description: {
      en: "Yellow lentils tempered with cumin, garlic and dried chilli.",
      ar: "عدس أصفر متشوّح بالكمون والتوم والشطة المجففة.",
    },
    image: photo("2024/04/dal-mahrani-yellow-scaled-1"),
  },
  {
    id: "khumb-makkai-palak",
    category: "vegetable-meals",
    name: "Khumb Makkai Palak",
    price: 265,
    description: {
      en: "Mushrooms and sweetcorn in a smooth spiced spinach sauce.",
      ar: "مشروم وذرة في صوص سبانخ ناعم متبّل.",
    },
    image: photo("2024/04/khumb-makai-palak-scaled-1"),
  },
  {
    id: "matar-paneer",
    category: "vegetable-meals",
    name: "Matar Paneer",
    price: 265,
    description: {
      en: "Paneer cheese and green peas in a tomato and onion gravy.",
      ar: "جبنة بانير وبسلة في صلصة طماطم وبصل.",
    },
    image: photo("2024/04/mater-paneer-scaled-1"),
  },
  {
    id: "mix-vegetables",
    category: "vegetable-meals",
    name: "Mix Vegetables",
    price: 265,
    description: {
      en: "Seasonal vegetables cooked together in a spiced onion and tomato masala.",
      ar: "خضار موسمي مطبوخ مع بعض في ماسالا بصل وطماطم متبّلة.",
    },
    image: photo("2024/04/mix-vegetables-scaled-1"),
  },
  {
    id: "palak-paneer",
    category: "vegetable-meals",
    name: "Palak Paneer",
    price: 265,
    description: {
      en: "Cubes of paneer cheese in a smooth, gently spiced spinach sauce.",
      ar: "مكعبات جبنة بانير في صوص سبانخ ناعم بتوابل هادية.",
    },
    image: photo("2024/04/palak-paneer-scaled-1"),
  },
  {
    id: "paneer-kofta",
    category: "vegetable-meals",
    name: "Paneer Kofta",
    price: 265,
    description: {
      en: "Paneer and potato dumplings in a rich, creamy curry.",
      ar: "كرات بانير وبطاطس في كاري كريمي غني.",
    },
    image: photo("2024/04/paneer-kofta-scaled-1"),
  },
  {
    id: "paneer-nawabi",
    category: "vegetable-meals",
    name: "Paneer Nawabi",
    price: 265,
    description: {
      en: "Paneer cheese in a rich, creamy nut-based royal gravy.",
      ar: "جبنة بانير في صلصة ملكية غنية بالكريمة والمكسرات.",
    },
    image: photo("2024/04/paneer-nawabi-scaled-1"),
  },
  {
    id: "paneer-tikka",
    category: "vegetable-meals",
    name: "Paneer Tikka",
    price: 250,
    description: {
      en: "Paneer cubes marinated in spiced yogurt and grilled in the tandoor.",
      ar: "مكعبات بانير متتبّلة في زبادي بالتوابل ومشوية في التندور.",
    },
    image: photo("2024/05/paneer-tikka-scaled-1", false),
  },
  {
    id: "shahi-paneer",
    category: "vegetable-meals",
    name: "Shahi Paneer",
    price: 265,
    description: {
      en: "Paneer cheese in a creamy tomato and cashew gravy.",
      ar: "جبنة بانير في صلصة طماطم وكاجو بالكريمة.",
    },
    image: photo("2024/04/Shahi-Paneer-scaled-1"),
  },
  {
    id: "tandoori-aloo",
    category: "vegetable-meals",
    name: "Tandoori Aloo",
    price: 250,
    description: {
      en: "Potatoes marinated in tandoori spices and roasted in the clay oven.",
      ar: "بطاطس متتبّلة بتوابل التندوري ومشوية في فرن الطين.",
    },
    image: photo("2024/05/Tandoori-Alo-scaled-1"),
  },
  {
    id: "tandoori-mushroom",
    category: "vegetable-meals",
    name: "Tandoori Mushroom",
    price: 250,
    description: {
      en: "Mushrooms marinated in spiced yogurt and roasted in the tandoor.",
      ar: "مشروم متتبّل في زبادي بالتوابل ومشوي في التندور.",
    },
    image: photo("2024/05/Tandoori-Mushroom-scaled-1"),
  },
  {
    id: "tare-baigan",
    category: "vegetable-meals",
    name: "Tare Baigan",
    price: 265,
    description: {
      en: "Spiced aubergine cooked in a tomato and onion masala.",
      ar: "باذنجان متبّل مطبوخ في ماسالا طماطم وبصل.",
    },
    image: photo("2024/04/tare-baigan-scaled-1"),
  },
  {
    id: "fish-masala",
    category: "fish-meals",
    name: "Fish Masala",
    price: 375,
    description: {
      en: "Fish fillet cooked in a spiced onion and tomato masala.",
      ar: "فيليه سمك مطبوخ في ماسالا بصل وطماطم متبّلة.",
    },
    image: photo("2024/05/Fish-Masala-scaled-1"),
  },
  {
    id: "fish-tikka",
    category: "fish-meals",
    name: "Fish Tikka (Grilled Fish Fillet)",
    price: 450,
    description: {
      en: "Fish fillet marinated in spiced yogurt and grilled in the tandoor.",
      ar: "فيليه سمك متتبّل في زبادي بالتوابل ومشوي في التندور.",
    },
    image: photo("2024/05/fish-Tikka-1-scaled-e1717195715554"),
  },
  {
    id: "kadai-prawns",
    category: "fish-meals",
    name: "Kadai Prawns",
    price: 600,
    description: {
      en: "Prawns stir-fried in a kadai with peppers, onion and freshly ground spices.",
      ar: "جمبري متقلّب في الكاداي مع فلفل وبصل وتوابل مطحونة طازة.",
    },
    image: photo("2024/05/Kadai-prawns-scaled-e1717194011653", false),
  },
  {
    id: "prawn-masala",
    category: "fish-meals",
    name: "Prawn Masala",
    price: 600,
    description: {
      en: "Prawns simmered in a rich onion and tomato masala.",
      ar: "جمبري مطبوخ في ماسالا بصل وطماطم غنية.",
    },
    image: photo("2024/05/Prawn-Masala-scaled-1"),
  },
  {
    id: "shahi-fish",
    category: "fish-meals",
    name: "Shahi Fish",
    price: 375,
    description: {
      en: "Fish fillet in a creamy, mildly spiced royal gravy.",
      ar: "فيليه سمك في صلصة ملكية كريمية بتوابل خفيفة.",
    },
    image: photo("2024/05/Shahi-Fish-scaled-1"),
  },
  {
    id: "tandoori-jhinga",
    category: "fish-meals",
    name: "Tandoori Jhinga",
    price: 750,
    description: {
      en: "Large prawns marinated in tandoori spices and grilled in the clay oven.",
      ar: "جمبري كبير متتبّل بتوابل التندوري ومشوي في فرن الطين.",
    },
    image: photo("2024/05/Tandoori-Jhinga-scaled-1"),
  },
  {
    id: "akpari-gosht",
    category: "meat-meals",
    name: "Akpari Gosht",
    price: 390,
    description: {
      en: "Tender lamb cooked in a rich, spiced house gravy.",
      ar: "لحم ضاني طري مطبوخ في صلصة البيت الغنية بالتوابل.",
    },
    image: photo("2024/04/akpari-gosht-scaled-1"),
  },
  {
    id: "kadai-gosht",
    category: "meat-meals",
    name: "Kadai Gosht",
    price: 390,
    description: {
      en: "Lamb cooked in a kadai with peppers, tomato and freshly ground spices.",
      ar: "لحم ضاني مطبوخ في الكاداي مع فلفل وطماطم وتوابل مطحونة طازة.",
    },
    image: photo("2024/04/kadai-gosht-scaled-1"),
  },
  {
    id: "keema-aloo",
    category: "meat-meals",
    name: "Keema Aloo",
    price: 390,
    description: {
      en: "Minced lamb and potatoes cooked with onion, tomato and spices.",
      ar: "لحم ضاني مفروم وبطاطس مطبوخين ببصل وطماطم وتوابل.",
    },
    image: photo("2024/04/keema-alo-scaled-1"),
  },
  {
    id: "lamb-korma",
    category: "meat-meals",
    name: "Lamb Korma",
    price: 390,
    description: {
      en: "Lamb in a mild, creamy sauce of yogurt, nuts and aromatic spices.",
      ar: "لحم ضاني في صوص خفيف كريمي بالزبادي والمكسرات والتوابل العطرية.",
    },
    image: photo("2024/04/lamb-korma-scaled-1"),
  },
  {
    id: "lamb-stew",
    category: "meat-meals",
    name: "Lamb Stew",
    price: 390,
    description: {
      en: "Lamb and vegetables slow-cooked in a gently spiced broth.",
      ar: "لحم ضاني وخضار مطبوخين على نار هادية في مرق بتوابل خفيفة.",
    },
    image: photo("2024/04/lamb-stew-scaled-1"),
  },
  {
    id: "lamb-vindaloo",
    category: "meat-meals",
    name: "Lamb Vindaloo",
    price: 390,
    description: {
      en: "A fiery Goan curry of lamb with vinegar, chilli and garlic.",
      ar: "كاري جوا الحار بلحم الضاني مع الخل والشطة والتوم.",
    },
    image: photo("2024/04/lamb-vindalo-scaled-1"),
  },
  {
    id: "lamb-kofta-aloo",
    category: "meat-meals",
    name: "Lamb Kofta Aloo",
    price: 390,
    description: {
      en: "Lamb meatballs and potatoes in a spiced onion and tomato curry.",
      ar: "كفتة لحم ضاني وبطاطس في كاري بصل وطماطم متبّل.",
    },
    image: photo("2024/04/lamb-kofta-alo-scaled-1"),
  },
  {
    id: "palak-gosht",
    category: "meat-meals",
    name: "Palak Gosht",
    price: 390,
    description: {
      en: "Lamb slow-cooked in a smooth, spiced spinach sauce.",
      ar: "لحم ضاني مطبوخ على نار هادية في صوص سبانخ ناعم متبّل.",
    },
    image: photo("2024/04/palak-gosht-scaled-1"),
  },
  {
    id: "ran-maharaja",
    category: "meat-meals",
    name: "Ran Maharaja",
    price: 495,
    description: {
      en: "The house leg of lamb, marinated in spices and slow-roasted.",
      ar: "فخدة ضاني البيت، متتبّلة بالتوابل ومشوية على نار هادية.",
    },
    image: photo("2024/05/Ran-Maharaja-1-scaled-1"),
  },
  {
    id: "rara-gosht",
    category: "meat-meals",
    name: "Rara Gosht",
    price: 390,
    description: {
      en: "Lamb pieces cooked with minced lamb in a thick, spiced masala.",
      ar: "قطع لحم ضاني مطبوخة مع لحم مفروم في ماسالا تقيلة متبّلة.",
    },
    image: photo("2024/04/rara-gosht-scaled-1"),
  },
  {
    id: "shami-kebab",
    category: "meat-meals",
    name: "Shami Kebab",
    price: 280,
    description: {
      en: "Pan-fried patties of minced meat and lentils with mint and spices.",
      ar: "أقراص لحم مفروم وعدس بالنعناع والتوابل، متحمّرة في الطاسة.",
    },
    image: photo("2024/05/Shami-Kebab-1-scaled-1"),
  },
  {
    id: "butter-chicken",
    category: "chicken-meals",
    name: "Butter Chicken",
    price: 365,
    description: {
      en: "Marinated chicken cooked in a rich tomato creamy sauce.",
      ar: "فراخ متتبّلة مطبوخة في صوص طماطم كريمي غني.",
    },
    image: photo("2024/04/butter-chicken-scaled-1"),
    spiceOptions: SPICE_OPTIONS,
  },
  {
    id: "chicken-korma",
    category: "chicken-meals",
    name: "Chicken Korma",
    price: 365,
    description: {
      en: "Chicken in a mild, creamy sauce of yogurt, nuts and aromatic spices.",
      ar: "فراخ في صوص خفيف كريمي بالزبادي والمكسرات والتوابل العطرية.",
    },
    image: photo("2024/04/chicken-korma-scaled-1"),
  },
  {
    id: "chicken-tikka",
    category: "chicken-meals",
    name: "Chicken Tikka",
    price: 380,
    description: {
      en: "Boneless chicken marinated in spiced yogurt and grilled in the tandoor.",
      ar: "فراخ من غير عضم متتبّلة في زبادي بالتوابل ومشوية في التندور.",
    },
    image: photo("2024/05/Chicken-Tikka-1-scaled-e1717195818613"),
  },
  {
    id: "chicken-tikka-masala",
    category: "chicken-meals",
    name: "Chicken Tikka Masala",
    price: 365,
    description: {
      en: "Grilled chicken tikka in a spiced, creamy tomato masala.",
      ar: "فراخ تكا مشوية في ماسالا طماطم كريمية متبّلة.",
    },
    image: photo("2024/04/chicken-tikka-masala-scaled-1"),
  },
  {
    id: "chicken-vindaloo",
    category: "chicken-meals",
    name: "Chicken Vindaloo",
    price: 365,
    description: {
      en: "A fiery Goan curry of chicken with vinegar, chilli and garlic.",
      ar: "كاري جوا الحار بالفراخ مع الخل والشطة والتوم.",
    },
    image: photo("2024/04/chicken-vindalo-scaled-1"),
  },
  {
    id: "kadai-chicken",
    category: "chicken-meals",
    name: "Kadai Chicken",
    price: 365,
    description: {
      en: "Chicken cooked in a kadai with peppers, tomato and freshly ground spices.",
      ar: "فراخ مطبوخة في الكاداي مع فلفل وطماطم وتوابل مطحونة طازة.",
    },
    image: photo("2024/04/kadai-chicken-scaled-1"),
  },
  {
    id: "kalimirchi-tikka",
    category: "chicken-meals",
    name: "Kalimirchi Tikka",
    price: 380,
    description: {
      en: "Chicken tikka marinated with cracked black pepper and cream, grilled in the tandoor.",
      ar: "فراخ تكا متتبّلة بالفلفل الأسود المجروش والكريمة ومشوية في التندور.",
    },
    image: photo("2024/05/Kalimirishi-Tikka-scaled-1"),
  },
  {
    id: "lasooni-tikka-chicken",
    category: "chicken-meals",
    name: "Lasooni Tikka Chicken",
    price: 380,
    description: {
      en: "Chicken tikka marinated with plenty of garlic and grilled in the tandoor.",
      ar: "فراخ تكا متتبّلة بتوم كتير ومشوية في التندور.",
    },
    image: photo("2024/05/Lasooni-Tikka-chicken-scaled-e1717195597342"),
  },
  {
    id: "murg-bahar",
    category: "chicken-meals",
    name: "Murg Bahar",
    price: 365,
    description: {
      en: "Chicken cooked in a rich, spiced house gravy.",
      ar: "فراخ مطبوخة في صلصة البيت الغنية بالتوابل.",
    },
    image: photo("2024/04/murg-bahar-scaled-1"),
  },
  {
    id: "murg-lajawab",
    category: "chicken-meals",
    name: "Murg Lajawab",
    price: 365,
    description: {
      en: "Chicken in a rich, creamy and gently spiced house curry.",
      ar: "فراخ في كاري البيت الغني الكريمي بتوابل هادية.",
    },
    image: photo("2024/04/murg-lajawab-scaled-1"),
  },
  {
    id: "murg-malai-tikka",
    category: "chicken-meals",
    name: "Murg Malai Tikka",
    price: 380,
    description: {
      en: "Chicken marinated in cream, cheese and cardamom, grilled in the tandoor.",
      ar: "فراخ متتبّلة بالكريمة والجبنة والحبهان ومشوية في التندور.",
    },
    image: photo("2024/05/Murg-Malai-Tikka-scaled-1"),
  },
  {
    id: "murg-seena-kathi",
    category: "chicken-meals",
    name: "Murg Seena Kathi",
    price: 380,
    description: {
      en: "Chicken breast marinated in spices and grilled on skewers.",
      ar: "صدور فراخ متتبّلة بالتوابل ومشوية على أسياخ.",
    },
    image: photo("2024/05/Murg-Seena-Kathi-scaled-1"),
  },
  {
    id: "palak-chicken",
    category: "chicken-meals",
    name: "Palak Chicken",
    price: 365,
    description: {
      en: "Chicken cooked in a smooth, spiced spinach sauce.",
      ar: "فراخ مطبوخة في صوص سبانخ ناعم متبّل.",
    },
    image: photo("2024/04/palak-chicken-scaled-1"),
  },
  {
    id: "reshmi-kebab",
    category: "chicken-meals",
    name: "Reshmi Kebab",
    price: 350,
    description: {
      en: "Silky minced chicken kebabs with cream and mild spices, grilled on skewers.",
      ar: "كباب فراخ مفرومة ناعم بالكريمة وتوابل خفيفة، مشوي على أسياخ.",
    },
    image: photo("2024/05/Reshmi-Kebab-1-scaled-1"),
  },
  {
    id: "shahi-murg",
    category: "chicken-meals",
    name: "Shahi Murg",
    price: 365,
    description: {
      en: "Chicken in a creamy, royal-style gravy with nuts and aromatic spices.",
      ar: "فراخ في صلصة ملكية كريمية بالمكسرات والتوابل العطرية.",
    },
    image: photo("2024/04/shahi-murg-scaled-1"),
  },
  {
    id: "tandoori-chicken",
    category: "chicken-meals",
    name: "Tandoori Chicken",
    price: 400,
    description: {
      en: "Chicken on the bone marinated in yogurt and tandoori spices, roasted in the clay oven.",
      ar: "فراخ بالعضم متتبّلة في زبادي وتوابل تندوري ومشوية في فرن الطين.",
    },
    image: photo("2024/05/Tandoori-Chicken-1-scaled-e1717195152728"),
  },
  {
    id: "tangri-chicken",
    category: "chicken-meals",
    name: "Tangri Chicken",
    price: 380,
    description: {
      en: "Chicken drumsticks marinated in spiced yogurt and grilled in the tandoor.",
      ar: "أوراك فراخ متتبّلة في زبادي بالتوابل ومشوية في التندور.",
    },
    image: photo("2024/05/Tangri-Chicken-1-scaled-1"),
  },
  {
    id: "aloo-naan",
    category: "indian-bread",
    name: "Aloo Naan",
    price: 100,
    description: {
      en: "Tandoor-baked naan stuffed with spiced potato.",
      ar: "عيش نان مخبوز في التندور ومحشي بطاطس متبّلة.",
    },
    image: photo("2024/05/Tandoori-Roti-scaled-1"),
  },
  {
    id: "poori",
    category: "indian-bread",
    name: "Poori",
    price: 45,
    description: {
      en: "Puffed, deep-fried whole-wheat bread.",
      ar: "عيش قمح كامل منفوخ ومقلي.",
    },
    image: photo("2024/05/poori-scaled-1"),
  },
  {
    id: "butter-naan",
    category: "indian-bread",
    name: "Butter Naan",
    price: 65,
    description: {
      en: "Soft tandoor-baked naan brushed with butter.",
      ar: "عيش نان طري مخبوز في التندور ومدهون زبدة.",
    },
    image: photo("2024/05/Butter-naan-scaled-1"),
  },
  {
    id: "cheese-naan",
    category: "indian-bread",
    name: "Cheese Naan",
    price: 100,
    description: {
      en: "Tandoor-baked naan filled with melted cheese.",
      ar: "عيش نان مخبوز في التندور ومحشي جبنة سايحة.",
    },
    image: photo("2024/05/Cheese-naan-scaled-1"),
  },
  {
    id: "garlic-naan",
    category: "indian-bread",
    name: "Garlic Naan",
    price: 65,
    description: {
      en: "Tandoor-baked naan topped with garlic, butter and coriander.",
      ar: "عيش نان مخبوز في التندور بالتوم والزبدة والكزبرة.",
    },
    image: photo("2024/05/Garlic-naan-scaled-1"),
  },
  {
    id: "keema-naan",
    category: "indian-bread",
    name: "Keema Naan",
    price: 125,
    description: {
      en: "Tandoor-baked naan stuffed with spiced minced lamb.",
      ar: "عيش نان مخبوز في التندور ومحشي لحم مفروم متبّل.",
    },
    image: photo("2024/05/poori-scaled-1"),
  },
  {
    id: "plain-naan",
    category: "indian-bread",
    name: "Plain Naan",
    price: 45,
    description: {
      en: "Classic soft naan, baked fresh in the tandoor.",
      ar: "عيش نان طري كلاسيكي، مخبوز طازة في التندور.",
    },
    image: photo("2024/05/Plain-naan-scaled-1"),
  },
  {
    id: "pudina-paratha",
    category: "indian-bread",
    name: "Pudina Paratha",
    price: 65,
    description: {
      en: "Layered whole-wheat flatbread with dried mint.",
      ar: "عيش بارثا قمح كامل طبقات بالنعناع المجفف.",
    },
    image: photo("2024/05/pudina-Paratha-scaled-1"),
  },
  {
    id: "tikka-naan",
    category: "indian-bread",
    name: "Tikka Naan",
    price: 125,
    description: {
      en: "Tandoor-baked naan stuffed with spiced chicken tikka.",
      ar: "عيش نان مخبوز في التندور ومحشي فراخ تكا متبّلة.",
    },
    image: photo("2024/05/Tikka-Naan-scaled-1"),
  },
  {
    id: "coconut-ice-cream",
    category: "dessert",
    name: "Coconut Ice Cream",
    price: 100,
    description: {
      en: "Creamy ice cream made with coconut.",
      ar: "آيس كريم كريمي بجوز الهند.",
    },
    image: photo("2024/05/Coconut-Icecream-scaled-1"),
  },
  {
    id: "gajar-ka-halwa",
    category: "dessert",
    name: "Gajar Ka Halwa",
    price: 80,
    description: {
      en: "Warm carrot pudding slow-cooked with milk, sugar, cardamom and nuts.",
      ar: "حلاوة جزر سخنة مطبوخة على مهل باللبن والسكر والحبهان والمكسرات.",
    },
    image: photo("2024/05/Kajarka-halwa-scaled-1"),
  },
  {
    id: "masala-chai",
    category: "dessert",
    name: "Masala Chai",
    price: 125,
    description: {
      en: "Black tea brewed with milk, ginger, cardamom and warm spices.",
      ar: "شاي أسود مغلي باللبن والزنجبيل والحبهان وتوابل دافية.",
    },
    image: photo("2024/05/Chai-masala-scaled-1"),
  },
  {
    id: "lassi-cumin-and-salt",
    category: "juices",
    name: "Lassi Cumin and Salt",
    price: 125,
    description: {
      en: "Chilled salted yogurt drink with roasted cumin.",
      ar: "مشروب زبادي ساقع بالملح والكمون المحمّص.",
    },
    image: photo("2024/05/Lasse-cumin-and-salt-scaled-1"),
  },
  {
    id: "lemon",
    category: "juices",
    name: "Lemon",
    price: 115,
    description: {
      en: "Freshly squeezed lemon juice.",
      ar: "عصير ليمون فريش.",
    },
    image: photo("2024/05/Lemon-juice-scaled-1"),
  },
  {
    id: "lemon-mint",
    category: "juices",
    name: "Lemon Mint",
    price: 115,
    description: {
      en: "Fresh lemon juice blended with mint leaves.",
      ar: "عصير ليمون فريش مضروب بورق النعناع.",
    },
    image: photo("2024/05/Lemon-mint-juice-scaled-1"),
  },
  {
    id: "mango",
    category: "juices",
    name: "Mango",
    price: 115,
    description: {
      en: "Fresh mango juice.",
      ar: "عصير مانجا فريش.",
    },
    image: photo("2024/05/Mango-juice-scaled-1"),
  },
  {
    id: "mango-lassi",
    category: "juices",
    name: "Mango Lassi",
    price: 125,
    description: {
      en: "Chilled yogurt drink blended with sweet mango.",
      ar: "مشروب زبادي ساقع مضروب بالمانجا.",
    },
    image: photo("2024/05/Mango-lassi-scaled-1"),
  },
  {
    id: "orange",
    category: "juices",
    name: "Orange",
    price: 115,
    description: {
      en: "Freshly squeezed orange juice.",
      ar: "عصير برتقال فريش.",
    },
    image: photo("2024/05/Orange-juice-scaled-1"),
  },
  {
    id: "aloo-raita",
    category: "yogurt",
    name: "Aloo Raita",
    price: 90,
    description: {
      en: "Cool yogurt with diced potato and roasted cumin.",
      ar: "زبادي ساقع ببطاطس مكعبات وكمون محمّص.",
    },
    image: photo("2024/04/aloo-raita-scaled-1"),
  },
  {
    id: "pineapple-raita",
    category: "yogurt",
    name: "Pineapple Raita",
    price: 90,
    description: {
      en: "Cool yogurt with sweet pineapple pieces.",
      ar: "زبادي ساقع بقطع أناناس.",
    },
    image: photo("2024/04/pineapple-raita-scaled-1"),
  },
  {
    id: "vegetable-raita",
    category: "yogurt",
    name: "Vegetable Raita",
    price: 90,
    description: {
      en: "Cool yogurt with cucumber, tomato, onion and roasted cumin.",
      ar: "زبادي ساقع بخيار وطماطم وبصل وكمون محمّص.",
    },
    image: photo("2024/04/vegetable-raita-scaled-1"),
  },
];
