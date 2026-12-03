// Fills PelikuLog with demo data: 20 popular films and series from 2025-2026 (from TMDB),
// 10 demo members who log all 20, review about 10 each in Taglish, rate them, make a list,
// pick favorites, follow each other, and like and comment on things.
//
// Run it from the server folder:   node src/scripts/seedDemo.js
// Remove all the demo members:      node src/scripts/seedDemo.js --reset
// (The 20 titles stay in the catalog either way.)
require("dotenv").config();
const bcrypt = require("bcrypt");
const db = require("../config/db");
const { tmdb, saveItems } = require("../utils/tmdb");

const DEMO_DOMAIN = "@pelikulog.test";

// ---------------------------------------------------------------------------
// THE 20 TITLES
// key: a short name used below. year: the year TMDB lists it under.
// Series show their first year on PelikuLog, so watched: when the 2025-2026 season came out
// (nobody logs it before then).
// ---------------------------------------------------------------------------
const FILMS = [
  { key: "kpop", name: "KPop Demon Hunters", year: 2025 },
  { key: "sinners", name: "Sinners", year: 2025 },
  { key: "superman", name: "Superman", year: 2025 },
  { key: "zootopia", name: "Zootopia 2", year: 2025 },
  { key: "wicked", name: "Wicked: For Good", year: 2025 },
  { key: "spiderman", name: "Spider-Man: Brand New Day", year: 2026 },
  { key: "odyssey", name: "The Odyssey", year: 2026 },
  { key: "toystory", name: "Toy Story 5", year: 2026 },
  { key: "mario", name: "The Super Mario Galaxy Movie", year: 2026 },
  { key: "prada", name: "The Devil Wears Prada 2", year: 2026 }
];

const SERIES = [
  { key: "squid", name: "Squid Game", year: 2021, watched: "2025-06-27" },
  { key: "wednesday", name: "Wednesday", year: 2022, watched: "2025-08-06" },
  { key: "stranger", name: "Stranger Things", year: 2016, watched: "2025-11-27" },
  { key: "tlou", name: "The Last of Us", year: 2023, watched: "2025-04-14" },
  { key: "lotus", name: "The White Lotus", year: 2021, watched: "2025-02-17" },
  { key: "bridgerton", name: "Bridgerton", year: 2020, watched: "2026-01-29" },
  { key: "euphoria", name: "Euphoria", year: 2019, watched: "2026-04-13" },
  { key: "boys", name: "The Boys", year: 2019, watched: "2026-04-09" },
  { key: "fallout", name: "Fallout", year: 2024, watched: "2025-12-17" },
  { key: "pitt", name: "The Pitt", year: 2025, watched: "2026-01-09" }
];

// ---------------------------------------------------------------------------
// THE 10 DEMO MEMBERS (password = username + 12345)
// mood: how generous their stars are compared with TMDB (+ is kinder, - is stricter)
// ---------------------------------------------------------------------------
const MEMBERS = [
  { username: "alex", name: "Alex", mood: 0, bio: "Movie marathon every weekend. Popcorn > sleep." },
  { username: "bea", name: "Bea", mood: 0.5, bio: "Iyakin sa sinehan. Pixar, musicals at kilig lang ako." },
  { username: "carlo", name: "Carlo", mood: -0.5, bio: "Film student daw. Strikto sa stars, sorry na agad." },
  { username: "denise", name: "Denise", mood: 0.25, bio: "Romcom girlie. Basta may kilig, may 5 stars." },
  { username: "enzo", name: "Enzo", mood: 0, bio: "Gamer by night, movie buff by weekend." },
  { username: "gab", name: "Gab", mood: -0.25, bio: "Series binger. Isang episode lang daw, sabi ko kagabi." },
  { username: "jasmine", name: "Jasmine", mood: 0.5, bio: "Comfort watches only ✨" },
  { username: "kyle", name: "Kyle", mood: -0.5, bio: "Horror at thriller. Mataas standards ko haha." },
  { username: "mika", name: "Mika", mood: 0.25, bio: "Puyat dahil sa series. Worth it naman lagi." },
  { username: "paolo", name: "Paolo", mood: 0, bio: "Barkada movie nights organizer." }
];

// The 2 demo members featured on Community (only if there's room for them out of 4)
const FEATURE = ["bea", "enzo"];

// Every demo member follows ney. These also follow olise.
const FOLLOW_ALL = "ney";
const FOLLOW_SOME = "olise";
const OLISE_FANS = ["alex", "bea", "denise", "gab", "jasmine", "mika"];

// ---------------------------------------------------------------------------
// REVIEWS: 5 per title, from the happiest to the least happy.
// Each title is reviewed by 5 of the 10 members, so everyone writes about 10.
// The happiest review goes to whoever rated it highest.
// ---------------------------------------------------------------------------
const REVIEWS = {
  kpop: [
    "Hindi ko na matanggal sa utak ko yung songs!! 😭 Ang ganda ng animation, parang buong music video yung movie. 10/10 sa barkada namin.",
    "Akala ko pambata lang, pero grabe yung soundtrack at fight scenes. Na-LSS ako buong linggo.",
    "Solid yung animation at yung kanta, sobrang catchy. Medyo mabilis lang yung story pero sulit.",
    "Maganda naman, pero overhyped ng konti for me. Yung music talaga yung bida dito.",
    "Okay lang. Gets ko bakit viral, pero di ako masyadong fan ng K-pop kaya medyo nakakaumay."
  ],
  sinners: [
    "Grabe, iba to. Ang galing ng acting, tapos yung music scenes? Kinilabutan ako sa sinehan. Must watch!",
    "Hindi siya yung typical na horror. May puso, may music, may takot. Ang ganda ng cinematography.",
    "Solid! Medyo slow sa simula pero sobrang worth it pag nag-umpisa na yung gulo.",
    "Maganda pero hindi pang-lahat. Medyo mahaba, at hindi ako sanay sa ganitong style ng horror.",
    "Ang ganda ng visuals pero medyo naligaw ako sa pacing. Okay lang for me."
  ],
  superman: [
    "Finally, Superman na masaya panoorin! Ang light ng vibe pero may puso. Gusto ko rin si Krypto haha.",
    "Ang feel-good! Bagay na bagay yung bagong Superman, tapos ang daming fun moments.",
    "Maganda, colorful at hindi masyadong seryoso. Medyo crowded lang sa dami ng characters.",
    "Okay siya, nag-enjoy naman ako. Pero parang ang dami nilang sinabay na kwento.",
    "Disente. Hindi siya bad, pero hindi rin ako na-wow. Pang-isang nood lang for me."
  ],
  zootopia: [
    "Sulit yung ilang taon na paghihintay! Sina Judy at Nick pa rin, sobrang kulit. Tawang-tawa kami.",
    "Ang cute at ang funny! Maganda din yung message, hindi lang pambata.",
    "Solid sequel. Hindi kasing fresh ng una pero ang saya pa rin panoorin.",
    "Okay siya, cute pero medyo predictable na yung kwento.",
    "Pang-family movie talaga. Nag-enjoy yung pamangkin ko, ako medyo inantok konti haha."
  ],
  wicked: [
    "Umiyak ako sa sinehan, walang hiya-hiya. 😭 Ang galing nila, lalo na pag kumakanta.",
    "Ang ganda ng songs at costumes. Ramdam mo yung friendship nila, sobrang emotional.",
    "Maganda pero mas gusto ko yung part 1. Pero yung vocals talaga, grabe.",
    "Okay lang. Medyo mabigat at mabagal yung ibang parts kumpara sa una.",
    "Hindi ako theater kid kaya medyo nahirapan ako. Pero ang galing ng production."
  ],
  spiderman: [
    "SOBRANG SULIT!! Naghiyawan buong sinehan. Isa na to sa pinakagusto kong Spider-Man movie.",
    "Ang ganda ng action scenes, tapos may puso pa rin yung kwento ni Peter. Babalikan ko to sa sinehan.",
    "Solid! Ang saya panoorin with barkada. May konting parts na mabagal pero sulit.",
    "Maganda naman, pero medyo mataas expectations ko kaya hindi ako masyadong na-wow.",
    "Okay lang. Ang ganda ng effects pero parang safe yung kwento."
  ],
  odyssey: [
    "Ang laki ng pelikulang to! Ang ganda ng visuals, ramdam mo yung epic na journey. Panoorin niyo sa malaking screen.",
    "Grabe yung cinematography at sound. Parang kasama ka sa barko. Solid acting din.",
    "Maganda pero mahaba. Ihanda niyo pantog niyo haha. Pero sulit.",
    "Ang ganda ng gawa pero medyo mabagal para sa akin. Hindi para sa mga inaantok.",
    "Ang galing ng visuals pero medyo nahirapan akong sundan. Okay lang overall."
  ],
  toystory: [
    "Bakit ganito Pixar, pinaiyak niyo na naman ako. 😭 Ang ganda, parang bumalik ako sa pagkabata.",
    "Ang cute at ang funny, pero may tagos pa rin sa puso. Sina Woody at Buzz pa rin ang the best.",
    "Maganda! Siguro hindi kasing ganda ng 3 pero ang saya pa rin.",
    "Okay siya. Cute pero parang sapat na sana yung Toy Story 4.",
    "Pambata talaga. Okay lang, pero hindi na ako masyadong na-hook."
  ],
  mario: [
    "Gamer since bata kaya iyak-tawa ako sa mga references! Ang ganda ng space levels sa big screen.",
    "Ang saya! Ang colorful at ang daming easter eggs. Bagay sa buong pamilya.",
    "Solid na fan service. Simple lang yung kwento pero nag-enjoy ako.",
    "Ang ganda ng animation pero parang video game cutscene lang yung story.",
    "Okay lang. Pang-bata at pang-gamer, kaya medyo hindi ako yung target audience."
  ],
  prada: [
    "Ang saya makita ulit sila! Ang ganda ng outfits at sobrang witty pa rin ng lines. Iconic!",
    "Nostalgic pero fresh pa rin. Ang galing pa rin ng acting, lalo na si Miranda.",
    "Nag-enjoy ako! Hindi kasing iconic ng una pero sulit para sa fashion at banter.",
    "Okay siya, fun panoorin. Pero parang wala nang masyadong bago.",
    "Medyo bitin. Ang ganda ng outfits pero mas gusto ko pa rin yung original."
  ],
  squid: [
    "Grabe yung final season, hindi ako nakahinga. Ang lakas pa rin ng tensyon hanggang dulo.",
    "Ang ganda ng games at ang intense ng bawat episode. Nag-binge ako overnight.",
    "Maganda pero mas gusto ko pa rin yung season 1. Pero sulit pa rin tapusin.",
    "Okay lang. Medyo mabigat at may mga parts na hinila masyado.",
    "Medyo disappointed ako sa takbo ng kwento. Pero ang galing pa rin ng production."
  ],
  wednesday: [
    "Si Wednesday pa rin ang pinaka-iconic! Ang ganda ng vibe, outfits at mystery. Binge agad.",
    "Ang saya at ang creepy at the same time. Bagay na bagay pa rin yung role sa kanya.",
    "Solid season. Medyo mabagal sa gitna pero maganda yung ending.",
    "Okay lang. Mas nagustuhan ko yung season 1, parang mas fresh noon.",
    "Medyo bumaba yung hype for me. Okay pa rin naman pang-chill watch."
  ],
  stranger: [
    "Ilang taon ko silang sinamahan tapos ganun yung finale?! Iyak malala. 😭 Salamat, Hawkins.",
    "Ang ganda ng huling season, ang laki ng scale. Parang pelikula bawat episode.",
    "Maganda at emotional. May mga episode na mahaba masyado pero sulit yung payoff.",
    "Okay siya pero parang ang daming characters na hindi nabigyan ng moment.",
    "Medyo humaba masyado. Pero dahil sa nostalgia, tinapos ko pa rin."
  ],
  tlou: [
    "Ang bigat ng season na to, hindi ako okay pagkatapos. Ang galing ng acting nila.",
    "Ang ganda ng world at ng mga eksena. Tense pero emotional, parang laro talaga.",
    "Solid pero ang sakit sa puso. Medyo mabagal lang yung ilang episode.",
    "Maganda pero hindi ko trip yung pacing ng season na to.",
    "Okay lang. Mas gusto ko yung season 1, mas tight yung kwento."
  ],
  lotus: [
    "Ang ganda ng Thailand season! Ang gaganda ng views tapos ang daming tsismis bawat character. Adik ako.",
    "Ang galing ng writing, ang awkward pero nakakatuwa. Hindi mo alam ang mangyayari hanggang dulo.",
    "Maganda pero slow burn talaga. Pag na-hook ka na, tuloy-tuloy na.",
    "Okay lang. Ang ganda ng setting pero ang bagal ng kwento for me.",
    "Medyo nainip ako sa mga unang episode. Pero gets ko bakit pinag-uusapan."
  ],
  bridgerton: [
    "KILIG OVERLOAD! 😍 Ang ganda ng love story ngayong season, ang ganda din ng costumes.",
    "Ang ganda ng chemistry ng leads. Isang upuan ko lang tinapos haha.",
    "Kilig pa rin naman pero medyo predictable na. Okay lang, guilty pleasure ko to.",
    "Maganda yung costumes at music, pero parang paulit-ulit na yung formula.",
    "Medyo nawala na yung magic for me. Pero okay pang background watch."
  ],
  euphoria: [
    "Ang ganda ng final season, ang galing pa rin ng acting at yung visuals parang painting.",
    "Mabigat pero sobrang galing. Ang ganda pa rin ng music at cinematography.",
    "Maganda pero hindi para sa lahat. Medyo mabigat yung mga tema.",
    "Ang ganda tingnan pero parang ang gulo ng kwento this season.",
    "Medyo nabitin ako sa ending. Ang tagal ng hinintay ko tapos ganun lang."
  ],
  boys: [
    "Ang wild pa rin hanggang dulo! Ang sarap kainisan ni Homelander, ang galing ng acting.",
    "Brutal at funny at the same time. Satisfying yung final season.",
    "Solid pero hindi para sa mahina ang sikmura haha. Ang ganda ng ending.",
    "Okay lang. Medyo naging sobra na yung gore for me.",
    "Medyo humina na kumpara sa early seasons. Pero okay pa rin tapusin."
  ],
  fallout: [
    "Ang saya ng season 2! Ang ganda ng world, weird pero sobrang nakakaaliw. Gusto ko na ng season 3.",
    "Ang ganda ng gawa, parang laro talaga. Ang galing ni Lucy at ng Ghoul.",
    "Solid. Medyo weird yung humor pero masasanay ka rin.",
    "Okay lang. Ang ganda ng sets pero minsan nalilito ako sa kwento.",
    "Hindi ako gamer kaya medyo naligaw ako. Pero ang ganda ng production."
  ],
  pitt: [
    "Pinakamagandang medical drama na napanood ko! Ang realistic, parang nasa ER ka talaga.",
    "Ang intense ng bawat episode. Saludo sa mga doctor at nurse dahil dito.",
    "Maganda pero nakaka-stress haha. Hindi pang-chill watch.",
    "Okay lang. Ang galing ng acting pero sobrang bigat para sa akin.",
    "Medyo hindi ko trip ang medical shows. Pero gets ko bakit gusto ng iba."
  ]
};

// How much each of the 5 reviews moves the stars (the happiest review gets a bit more)
const REVIEW_TONE = [0.5, 0.25, 0, -0.5, -1];

// Short replies left on some reviews and lists
const COMMENTS = [
  "Sameee 😭",
  "Agree ako dito!",
  "Grabe ka naman haha",
  "Panoorin ko na nga to",
  "Salamat, walang spoiler!",
  "Hindi ako agree pero respeto 😂",
  "Ito talaga yung pinaka-hype!",
  "Nood tayo ulit next week!",
  "Kaya pala ang ingay sa GC",
  "Underrated tong review mo",
  "Solid list! Sinave ko na",
  "Dagdag mo pa yung isa pa haha"
];

// ---------------------------------------------------------------------------
// ONE LIST PER MEMBER (titles by key; "top10" means their 10 highest rated)
// ---------------------------------------------------------------------------
const LISTS = {
  alex: { name: "My Top 10 ng 2025-2026", description: "Pinakagusto ko ngayong taon, ranked. Huwag kayong magalit.", titles: "top10" },
  bea: { name: "Iyak Malala 😭", description: "Magdala kayo ng tissue. Seryoso.", titles: ["toystory", "wicked", "tlou", "stranger", "zootopia", "kpop"] },
  carlo: { name: "Sulit sa Sinehan", description: "Panoorin niyo to sa pinakamalaking screen na kaya niyo.", titles: ["odyssey", "sinners", "superman", "spiderman", "mario", "wicked"] },
  denise: { name: "Kilig Overload", description: "Para sa mga hopeless romantic na tulad ko.", titles: ["bridgerton", "prada", "wicked", "kpop", "wednesday", "euphoria"] },
  enzo: { name: "Pang-Barkada Movie Night", description: "Mga pinanood namin ng tropa, walang tapon.", titles: ["spiderman", "mario", "kpop", "superman", "zootopia", "toystory", "fallout"] },
  gab: { name: "Binge mo 'to sa Weekend", description: "Isang episode lang daw. Sige.", titles: ["squid", "stranger", "pitt", "fallout", "boys", "lotus", "wednesday"] },
  jasmine: { name: "Comfort Watches ✨", description: "Pag pagod ka at gusto mo lang sumaya.", titles: ["zootopia", "toystory", "prada", "wednesday", "bridgerton", "kpop"] },
  kyle: { name: "Pampakaba Night", description: "Hindi ako natakot. (Sinungaling.)", titles: ["sinners", "stranger", "tlou", "squid", "wednesday", "fallout"] },
  mika: { name: "Mga Series na Sumira ng Tulog Ko", description: "3AM na naman. Worth it.", titles: ["euphoria", "lotus", "stranger", "squid", "pitt", "tlou", "boys"] },
  paolo: { name: "Rewatch Ko 'to, Promise", description: "Isang beses ay hindi sapat.", titles: ["sinners", "odyssey", "fallout", "pitt", "superman", "spiderman"] }
};

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------

// The same "random" numbers every run, so the demo always looks the same
let seed = 2026;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function pick(list) {
  return list[Math.floor(random() * list.length)];
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Rounds to the nearest half star, between 1 and 5
function stars(value) {
  return Math.min(5, Math.max(1, Math.round(value * 2) / 2));
}

// "2026-03-14 19:42:00", a random time on a day between from and to (YYYY-MM-DD)
function randomMoment(from, to) {
  const start = new Date(`${from}T00:00:00`).getTime();
  const end = Math.max(start, new Date(`${to}T00:00:00`).getTime());
  const day = new Date(start + random() * (end - start));
  const hour = 9 + Math.floor(random() * 14);
  const minute = Math.floor(random() * 60);
  const pad = (n) => String(n).padStart(2, "0");
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())} ${pad(hour)}:${pad(minute)}:00`;
}

// A moment a little after another one (up to `days` later, never after today)
function later(moment, days, today) {
  const date = moment.slice(0, 10);
  const until = new Date(new Date(`${date}T00:00:00`).getTime() + days * 86400000);
  const last = until.toISOString().slice(0, 10) > today ? today : until.toISOString().slice(0, 10);
  return randomMoment(date, last);
}

// Finds a title on TMDB by name and year, saves it, and returns our title row
async function loadTitle(item, mediaType) {
  const path = mediaType === "movie" ? "search/movie" : "search/tv";
  const yearKey = mediaType === "movie" ? "primary_release_year" : "first_air_date_year";
  const data = await tmdb(path, { query: item.name, [yearKey]: item.year, include_adult: "false" });
  const results = (data.results || []).filter((result) => result.poster_path);
  const exact = results.find((result) => (result.title || result.name || "").toLowerCase() === item.name.toLowerCase());
  const found = exact || results[0];

  if (!found) return null;

  await saveItems([found], mediaType);

  const type = mediaType === "movie" ? "film" : "series";
  const [rows] = await db.query("SELECT * FROM titles WHERE tmdb_id = ? AND type = ?", [found.id, type]);
  const title = rows[0];

  title.key = item.key;
  title.watchedFrom = item.watched || found.release_date || `${item.year}-01-01`;
  return title;
}

// ---------------------------------------------------------------------------
// MAIN
// ---------------------------------------------------------------------------
async function reset() {
  const [result] = await db.query("DELETE FROM users WHERE email LIKE ?", [`%${DEMO_DOMAIN}`]);
  console.log(`Removed ${result.affectedRows} demo members and everything they made.`);
}

async function main() {
  if (process.argv.includes("--reset")) {
    await reset();
    return;
  }

  const [existing] = await db.query("SELECT COUNT(*) AS total FROM users WHERE email LIKE ?", [`%${DEMO_DOMAIN}`]);
  if (existing[0].total > 0) {
    console.log("The demo members are already there. To make them again, run:  node src/scripts/seedDemo.js --reset");
    return;
  }

  const today = new Date().toISOString().slice(0, 10);

  // 1. The 20 titles
  console.log("Loading the 20 titles from TMDB...");
  const titles = [];
  for (const item of FILMS) titles.push({ item, row: await loadTitle(item, "movie") });
  for (const item of SERIES) titles.push({ item, row: await loadTitle(item, "tv") });

  const usable = [];
  titles.forEach(({ item, row }) => {
    if (!row) {
      console.log(`  Not found on TMDB, skipped: ${item.name}`);
    } else if (row.watchedFrom > today) {
      console.log(`  Not out yet, skipped: ${item.name}`);
    } else {
      usable.push(row);
      console.log(`  ${row.title} (${row.year})`);
    }
  });
  const byKey = Object.fromEntries(usable.map((title) => [title.key, title]));

  // 2. The 10 members
  console.log("Making the 10 demo members...");
  const members = [];
  for (const member of MEMBERS) {
    const [taken] = await db.query("SELECT id FROM users WHERE username = ?", [member.username]);
    if (taken.length > 0) {
      console.log(`  Username "${member.username}" is already used by someone else, skipped.`);
      continue;
    }

    const hash = await bcrypt.hash(`${member.username}12345`, 10);
    const joined = randomMoment("2025-01-05", "2025-02-10");
    const [result] = await db.query(
      `INSERT INTO users (username, email, password_hash, display_name, bio, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [member.username, `${member.username}${DEMO_DOMAIN}`, hash, member.name, member.bio, joined]
    );
    members.push({ ...member, id: result.insertId, ratings: {} });
  }
  const byName = Object.fromEntries(members.map((member) => [member.username, member]));

  // 3. Star ratings: TMDB's score out of 10 turned into stars, moved by each member's mood
  usable.forEach((title) => {
    const base = title.tmdb_rating ? Number(title.tmdb_rating) / 2 : 3.5;
    members.forEach((member) => {
      member.ratings[title.key] = stars(base + member.mood + pick([-0.5, 0, 0, 0.5]));
    });
  });

  // 4. Reviews: 5 members per title, the happiest review to the highest rating
  const reviewsOf = {}; // username -> { titleKey: { text, rating } }
  members.forEach((member) => { reviewsOf[member.username] = {}; });

  const reviewCount = Object.fromEntries(members.map((member) => [member.username, 0]));

  shuffle(usable).forEach((title) => {
    // The 5 members with the fewest reviews so far (ties picked at random), so everyone ends up with about 10
    const reviewers = shuffle(members)
      .sort((a, b) => reviewCount[a.username] - reviewCount[b.username])
      .slice(0, 5)
      .sort((a, b) => b.ratings[title.key] - a.ratings[title.key]);

    reviewers.forEach((member, i) => {
      reviewCount[member.username] += 1;
      const rating = stars(member.ratings[title.key] + REVIEW_TONE[i]);
      member.ratings[title.key] = rating; // the diary uses the same stars as the review
      reviewsOf[member.username][title.key] = { text: REVIEWS[title.key][i], rating };
    });
  });

  // 5. Diary entries (all 20 for everyone) and reviews
  console.log("Logging, rating and reviewing...");
  const reviewIds = [];
  for (const member of members) {
    for (const title of usable) {
      const moment = randomMoment(title.watchedFrom, today);
      const rating = member.ratings[title.key];

      await db.query(
        `INSERT INTO diary_entries (user_id, title_id, status, rating, watched_on, created_at, updated_at)
         VALUES (?, ?, 'completed', ?, ?, ?, ?)`,
        [member.id, title.id, rating, moment.slice(0, 10), moment, moment]
      );

      const review = reviewsOf[member.username][title.key];
      if (review) {
        const posted = later(moment, 1, today);
        const [result] = await db.query(
          `INSERT INTO reviews (user_id, title_id, rating, body, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [member.id, title.id, review.rating, review.text, posted, posted]
        );
        reviewIds.push({ id: result.insertId, author: member.id, posted });
      }

      // Liked titles: everything rated 4.5 or more, and some of the 4s
      if (rating >= 4.5 || (rating === 4 && random() < 0.3)) {
        await db.query("INSERT INTO title_likes (user_id, title_id, created_at) VALUES (?, ?, ?)", [member.id, title.id, moment]);
      }
    }
  }

  // 6. Top 5 favorite films and series: their highest rated
  for (const member of members) {
    for (const type of ["film", "series"]) {
      const top = shuffle(usable.filter((title) => title.type === type))
        .sort((a, b) => member.ratings[b.key] - member.ratings[a.key])
        .slice(0, 5);

      for (let i = 0; i < top.length; i++) {
        await db.query("INSERT INTO favorites (user_id, kind, position, title_id) VALUES (?, ?, ?, ?)", [member.id, type, i + 1, top[i].id]);
      }
    }
  }

  // 7. One list each
  console.log("Making the lists...");
  const listIds = [];
  for (const member of members) {
    const plan = LISTS[member.username];
    const keys = plan.titles === "top10"
      ? [...usable].sort((a, b) => member.ratings[b.key] - member.ratings[a.key]).slice(0, 10).map((title) => title.key)
      : plan.titles;
    const items = keys.map((key) => byKey[key]).filter(Boolean);
    const made = randomMoment("2026-05-01", today);

    const [result] = await db.query(
      "INSERT INTO lists (user_id, name, description, is_public, created_at) VALUES (?, ?, ?, TRUE, ?)",
      [member.id, plan.name, plan.description, made]
    );
    for (let i = 0; i < items.length; i++) {
      await db.query("INSERT INTO list_items (list_id, title_id, position) VALUES (?, ?, ?)", [result.insertId, items[i].id, i + 1]);
    }
    listIds.push({ id: result.insertId, author: member.id, made });
  }

  // 8. Follows: everyone follows ney, some follow olise, and each follows 3 to 5 other demo members
  console.log("Following, liking and commenting...");
  const [special] = await db.query(
    "SELECT id, username FROM users WHERE LOWER(username) IN (?, ?) OR LOWER(display_name) IN (?, ?)",
    [FOLLOW_ALL, FOLLOW_SOME, FOLLOW_ALL, FOLLOW_SOME]
  );
  const findSpecial = (name) => special.find((user) => user.username.toLowerCase() === name) || null;
  const ney = findSpecial(FOLLOW_ALL);
  const olise = findSpecial(FOLLOW_SOME);

  for (const member of members) {
    const follows = new Set();
    if (ney) follows.add(ney.id);
    if (olise && OLISE_FANS.includes(member.username)) follows.add(olise.id);
    shuffle(members.filter((other) => other.id !== member.id))
      .slice(0, 3 + Math.floor(random() * 3))
      .forEach((other) => follows.add(other.id));

    for (const followingId of follows) {
      await db.query("INSERT IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)", [
        member.id, followingId, randomMoment("2025-02-15", today)
      ]);
    }
  }
  if (!ney) console.log(`  No account named "${FOLLOW_ALL}" was found, so nobody followed it.`);
  if (!olise) console.log(`  No account named "${FOLLOW_SOME}" was found, so nobody followed it.`);

  // 9. Likes and comments on reviews, likes and saves on lists
  for (const review of reviewIds) {
    const fans = shuffle(members.filter((member) => member.id !== review.author)).slice(0, Math.floor(random() * 6));
    for (const fan of fans) {
      await db.query("INSERT INTO likes (user_id, review_id, created_at) VALUES (?, ?, ?)", [fan.id, review.id, later(review.posted, 5, today)]);
    }
    if (random() < 0.3) {
      const commenter = pick(members.filter((member) => member.id !== review.author));
      await db.query("INSERT INTO comments (review_id, user_id, body, created_at) VALUES (?, ?, ?, ?)", [
        review.id, commenter.id, pick(COMMENTS), later(review.posted, 3, today)
      ]);
    }
  }

  for (const list of listIds) {
    const fans = shuffle(members.filter((member) => member.id !== list.author)).slice(0, 2 + Math.floor(random() * 5));
    for (const fan of fans) {
      await db.query("INSERT INTO list_likes (user_id, list_id, created_at) VALUES (?, ?, ?)", [fan.id, list.id, later(list.made, 7, today)]);
      if (random() < 0.4) {
        await db.query("INSERT INTO list_saves (user_id, list_id, created_at) VALUES (?, ?, ?)", [fan.id, list.id, later(list.made, 7, today)]);
      }
    }
    if (random() < 0.6) {
      const commenter = pick(members.filter((member) => member.id !== list.author));
      await db.query("INSERT INTO list_comments (list_id, user_id, body, created_at) VALUES (?, ?, ?, ?)", [
        list.id, commenter.id, pick(COMMENTS), later(list.made, 5, today)
      ]);
    }
  }

  // 10. Feature 2 demo members on Community, if there's room (4 at most)
  const [[{ featured }]] = await db.query("SELECT COUNT(*) AS featured FROM users WHERE is_featured = 1");
  const room = Math.max(0, 4 - Number(featured));
  const toFeature = FEATURE.map((username) => byName[username]).filter(Boolean).slice(0, room);
  for (const member of toFeature) {
    await db.query("UPDATE users SET is_featured = 1 WHERE id = ?", [member.id]);
  }

  console.log("");
  console.log(`Done: ${members.length} members, ${usable.length} titles, ${members.length * usable.length} logs, ${reviewIds.length} reviews, ${listIds.length} lists.`);
  if (toFeature.length > 0) console.log(`Featured on Community: ${toFeature.map((m) => m.name).join(", ")}`);
  console.log("Log in as any of them with the username + 12345, e.g. alex / alex12345.");
}

main()
  .catch((error) => {
    console.error("Could not add the demo data:", error.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
