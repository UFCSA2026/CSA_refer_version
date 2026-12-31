// The restaurants Gator Eats starts with, from public listings read in December 2026. After that the board looks after
// the list on the dashboard: a place it edits or removes stays that way, and a name added here is added once.
// An address is only given where a listing had one. English name, cuisine, level, address, Chinese name.
const places = [
  // Chinese
  ["Sohao Cafe", "sichuan", "dinein", "3045 SW 34th St #16"],
  ["Nine Spices Fondue", "hotpot", "dinein", "3333 SW 34th St"],
  ["Ten Seconds Yunnan Rice Noodles", "northern", "dinein", "5248 SW 34th St", "十秒到云南过桥米线"],
  ["Yummy House", "cantonese", "dinein", "3102 SW 34th St"],
  ["Golden Buddha", "cantonese", "dinein", "613 NW 16th Ave"],
  ["Mr. Han’s Restaurant", "chinese", "dinein"], ["Gator China", "chinese", "takeout"], ["Chop Stix Cafe", "chinese", "dinein"], ["Bambuu Asian Eatery", "chinese", "takeout"],
  ["First Wok", "chinese", "takeout", "5168 SW 34th St"], ["China Wok", "chinese", "takeout", "5705 SW 75th St"], ["China Star", "chinese", "takeout", "2120 SW 13th St"],
  ["China Garden", "chinese", "takeout"], ["Asian Wok & Grill", "chinese", "takeout"], ["Chan’s Chinese Food", "chinese", "takeout", "9200 NW 39th Ave"],
  ["Wok N Roll", "chinese", "takeout"], ["Panda Express", "chinese", "takeout", "", "熊猫快餐"],
  // Japanese and Korean
  ["Dragonfly Modern Izakaya & Sushi", "japanese", "finedining", "201 SE 2nd Ave #104"], ["Kinya Ramen Sushi & Yakitori", "japanese", "dinein", "1999 NW 43rd St, Unit 1"],
  ["Kasai Sushi Bar & Kitchen", "japanese", "dinein", "4401 NW 25th Pl, Suite C"], ["Volcanic Sushi + Sake", "japanese", "dinein"], ["Yamato Japanese Steakhouse", "japanese", "dinein", "526 NW 60th St"],
  ["Edo Japanese Steakhouse", "japanese", "dinein"], ["Kushi & Co.", "japanese", "takeout", "Bo Diddley Plaza"], ["Miya Sushi", "japanese", "dinein"], ["Taste Asian Cuisine & Sushi", "japanese", "dinein", "4860 NW 39th Ave"],
  ["Bento Asian Kitchen + Sushi", "japanese", "takeout", "3841 SW Archer Rd"], ["Poke Fusion Bowl", "japanese", "takeout", "2124 SW 34th St"],
  ["Momoyaki", "korean", "dinein", "1624 SW 13th St"], ["Mini Momo", "korean", "dinein", "2441 NW 43rd St, Suite 12"], ["Beque Holic", "korean", "dinein", "3812 W Newberry Rd"],
  ["Bonchon", "korean", "dinein", "3205 Clark Butler Blvd, Suite 50", "本村炸鸡"],
  // Southeast Asian
  ["Tup Tim Thai", "southeast", "dinein", "1232 W University Ave"], ["Bangkok Square", "southeast", "dinein"], ["Eim Thai", "southeast", "dinein", "220 NW 8th Ave"],
  ["Tim’s Thai Restaurant", "southeast", "dinein", "501 NW 23rd Ave"], ["Pho House", "southeast", "dinein", "6 S Main St"], ["Zen Noodle Bar", "southeast", "dinein", "3117 SW 34th St"], ["Liquid Ginger", "southeast", "dinein"],
  // Indian and Mediterranean
  ["Indian Cuisine", "indian", "dinein", "3550 SW 34th St"], ["Kabab House", "indian", "dinein", "2022 SW 34th St"], ["Mint Indian Cuisine", "indian", "dinein", "7625 W Newberry Rd"],
  ["Indian Aroma", "indian", "dinein", "1310 SW 13th St"], ["Manzil Fine Indian Dining", "indian", "dinein", "6500 SW Archer Rd"],
  ["Gyro Plus", "mediterranean", "takeout", "2409 SW 13th St"], ["Zeezenia", "mediterranean", "takeout", "2325 SW 13th St"], ["CAVA", "mediterranean", "takeout", "1404 W University Ave"],
  ["Taziki’s Mediterranean Café", "mediterranean", "takeout", "2905 SW 42nd St, Suite 10"], ["The Spot", "mediterranean", "takeout"],
  // Mexican and Latin
  ["La Tienda Latina", "latin", "dinein", "2204 SW 13th St"], ["Las Carretas", "latin", "dinein", "3501 SW 2nd Ave"], ["Tacos 352", "latin", "takeout", "8181 NW 39th Ave"],
  ["El Indio", "latin", "takeout", "407 NW 13th St"], ["Boca Fiesta", "latin", "dinein", "232 SE 1st St"], ["Mi Apá Latin Cafe", "latin", "dinein", "114 SW 34th St"],
  ["Flaco’s Cuban Bakery", "latin", "takeout", "200 W University Ave"], ["Muñeca’s Taco Garden", "latin", "dinein", "317 SW 4th Ave"], ["Nopal", "latin", "dinein", "5112 NW 34th Blvd"],
  ["Burrito Factory & Cantina", "latin", "takeout"], ["Tijuana Flats", "latin", "takeout", "1720 W University Ave"], ["Sublime Tacos", "latin", "takeout"], ["La Pasadita", "latin", "dinein", "4126 NW 6th St"],
  ["Samba Brazilian Kitchen", "latin", "dinein"], ["Reggae Shack Cafe", "latin", "dinein"],
  // Italian and pizza
  ["Satchel’s Pizza", "italian", "dinein", "1800 NE 23rd Ave"], ["Leonardo’s Pizza", "italian", "dinein", "4131 NW 16th Blvd"], ["Piesanos Stone Fired Pizza", "italian", "dinein", "1250 W University Ave"],
  ["Blaze Pizza", "italian", "takeout", "3617 SW Archer Rd"], ["Humble Wood Fire", "italian", "dinein", "619 S Main St"], ["Five Star Pizza", "italian", "takeout"], ["Big Lou’s NY Style Pizzeria", "italian", "dinein"],
  ["Pomodoro Cafe", "italian", "dinein", "9200 NW 39th Ave, Unit 100"], ["Amelia’s Fine Italian Cuisine", "italian", "finedining", "235 S Main St"], ["Carrabba’s Italian Grill", "italian", "dinein"],
  // American, burgers and seafood
  ["The Top", "american", "dinein", "30 N Main St"], ["The Swamp Restaurant", "american", "dinein", "1104 SW 2nd Ave"], ["Cry Baby’s", "american", "dinein", "1 W University Ave"], ["DJ’s Cast Iron Burgers", "american", "takeout"],
  ["Mom’s OG", "american", "takeout"], ["Northwest Grille", "american", "dinein", "5115 NW 39th Ave"], ["Pirates’ Grill", "american", "dinein"], ["Ford’s Garage", "american", "dinein"],
  ["Raising Cane’s", "american", "takeout", "1680 W University Ave, Suite 20"], ["Culver’s", "american", "takeout", "4036 SW 30th Pl"], ["Chicken Salad Chick", "american", "takeout", "4062 Plaza Blvd, Suite 20"],
  ["Cracker Barrel", "american", "dinein"], ["Karma Cream", "american", "takeout", "607 W University Ave"],
  // Steak and barbecue
  ["Mark’s Prime Steakhouse", "steak", "finedining", "201 SE 2nd Ave #102"], ["Prime & Pearl", "steak", "finedining"], ["Embers Wood Grill", "steak", "finedining", "3545 SW 34th St, Suite A"],
  ["Paramount Grill", "american", "finedining", "12 SW 1st Ave"], ["Covey Kitchen + Cocktails", "american", "finedining", "Hotel ELEO"],
  ["Texas Roadhouse", "steak", "dinein", "3984 SW 43rd St"], ["4 Rivers Smokehouse", "steak", "takeout", "3262 SW 35th Blvd"], ["Mojo Hogtown Bar-B-Que", "steak", "dinein", "12 SE 2nd Ave"],
  ["Top Hog BBQ", "steak", "takeout", "6500 SW Archer Rd, Suite E"], ["Sonny’s BBQ", "steak", "dinein", "3635 SW Archer Rd"], ["Adam’s Rib Co.", "steak", "takeout"],
  // Breakfast and brunch
  ["43rd Street Deli & Breakfast House", "breakfast", "dinein", "3483 SW Williston Rd"], ["Peach Valley Cafe", "breakfast", "dinein", "3275 SW 34th St"], ["Metro Diner", "breakfast", "dinein", "2130 SW 34th St"],
  ["Maple Street Biscuit Company", "breakfast", "takeout", "3904 SW Archer Rd"], ["Flying Biscuit Cafe", "breakfast", "dinein"], ["Another Broken Egg Cafe", "breakfast", "dinein"], ["First Watch", "breakfast", "dinein"],
  ["Keke’s Breakfast Cafe", "breakfast", "dinein", "Butler North"], ["Bagels Unlimited", "breakfast", "takeout"], ["Jeff’s Bagel Run", "breakfast", "takeout", "Butler Plaza"], ["Panera Bread", "breakfast", "takeout", "3443 SW Archer Rd"],
  // Tea, coffee and dessert
  ["Tea Moment", "tea", "takeout", "16 NW 18th St"], ["Kung Fu Tea", "tea", "takeout", "3102 SW 34th St, Suite A", "功夫茶"], ["TAN-CHA", "tea", "takeout", "1111 W University Ave"], ["Zero Degrees", "tea", "takeout", "3033 SW 34th St"],
  ["Frosty Fox", "tea", "takeout", "3265 SW 34th St, Suite 2"], ["Tyummi Boba Bar", "tea", "takeout", "2905 SW 42nd St, Suite 60"], ["Bestea & The Loop Cake", "tea", "takeout", "3045 SW 34th St #20"],
  ["Volta Coffee, Tea & Chocolate", "tea", "takeout", "48 SW 2nd St"], ["Pascal’s Coffeehouse", "tea", "takeout", "112 NW 16th St"], ["Sweet Dreams Ice Cream", "tea", "takeout", "3437 W University Ave"],
  ["Mayday Ice Cream", "tea", "takeout", "214 SE 2nd Ave"], ["Patticakes", "tea", "takeout", "9124 SW 51st Rd"], ["Kilwins", "tea", "takeout", "4949 Celebration Pointe Ave"], ["Joyfully Baked", "tea", "takeout", "220 NW 8th Ave, Suite 10"],
  ["Ice Cream & Crêpes Eatery", "tea", "takeout", "1025 W University Ave"], ["SweetBerries", "tea", "takeout"], ["Uppercrust Bakery", "tea", "takeout"],
];
export const firstEats = places.map(([name, cuisine, level, address = "", zh = ""]) => ({ name: [name, zh], cuisine, level, price: 0, dish: "", address }));
export const plainName = (value) => value.toLowerCase().replace(/[\s\p{P}]/gu, "");

// Adds the names that were never added before. Places students had put on the list already are left alone.
export async function fillEats(db) {
  const { results } = await db.prepare("SELECT name FROM ufcsa_hub_seeds").all(), done = new Set(results.map((row) => row.name));
  const fresh = firstEats.filter(({ name }) => !done.has(plainName(name[0])));
  if (!fresh.length) return;
  const there = new Set((await db.prepare("SELECT data FROM ufcsa_hub_eats").all()).results.flatMap((row) => JSON.parse(row.data).name.filter(Boolean).map(plainName)));
  await db.batch([
    db.prepare("INSERT INTO ufcsa_hub_seeds (name) SELECT value FROM json_each(?)").bind(JSON.stringify(fresh.map(({ name }) => plainName(name[0])))),
    db.prepare("INSERT INTO ufcsa_hub_eats (author,created,data) SELECT '', ?, value FROM json_each(?)").bind(Date.now(), JSON.stringify(fresh.filter(({ name }) => !name.some((part) => part && there.has(plainName(part)))))),
  ]);
}
