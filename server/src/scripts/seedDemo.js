// Fills PelikuLog with demo data: 20 popular films and series from 2025-2026 (from TMDB),
// and 10 demo members, each with their own personality: they log all 20, review about 10
// in their own Taglish voice, pick top 5 favorites (any year), make a list, follow each other,
// and like and comment on things.
//
// Run it from the server folder:   node src/scripts/seedDemo.js
//   Running it again replaces the old demo members with fresh ones.
// Remove all the demo members:      node src/scripts/seedDemo.js --reset
// The live database (TiDB):         node src/scripts/seedDemo.js --env=.env.live
// (The titles stay in the catalog either way.)
// --env=.env.live reads another settings file (the live TiDB database); otherwise .env
const envArg = process.argv.find((arg) => arg.startsWith("--env="));
require("dotenv").config({ path: envArg ? envArg.slice("--env=".length) : ".env" });
const bcrypt = require("bcrypt");
const db = require("../config/db");
const { tmdb, saveItems } = require("../utils/tmdb");

const DEMO_DOMAIN = "@pelikulog.test";

// ---------------------------------------------------------------------------
// THE 20 TITLES EVERYONE LOGS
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
// THE 10 DEMO MEMBERS (password = name + "@pelikulog", e.g. Alex@pelikulog)
// mood: how generous their stars are compared with TMDB, for the titles they log but don't review
// ---------------------------------------------------------------------------
const MEMBERS = [
  { username: "alex", name: "Alex", mood: 0.25, bio: "Action, explosions, IMAX. Kung may sequel, nandun ako opening day." },
  { username: "bea", name: "Bea", mood: 0.5, bio: "Iiyak ako sa kahit anong Pixar. Hindi ito joke. 🥲" },
  { username: "carlo", name: "Carlo", mood: -0.75, bio: "Film student. Strikto sa stars, pero patas. Lino Brocka supremacy." },
  { username: "denise", name: "Denise", mood: 0.25, bio: "Romcom girlie 💌 Basta may slow burn, may 5 stars ka sakin." },
  { username: "enzo", name: "Enzo", mood: 0, bio: "Gamer muna bago movie buff. Lahat ng pelikula may boss fight sa utak ko." },
  { username: "gab", name: "Gab", mood: -0.25, bio: "Isang episode lang daw. Ngayon 4AM na." },
  { username: "jasmine", name: "Jasmine", mood: 0.5, bio: "Comfort watches, cozy blanket, iced coffee ✨" },
  { username: "kyle", name: "Kyle", mood: -0.5, bio: "Horror at thriller lang. Hindi ako natatakot (natatakot ako)." },
  { username: "mika", name: "Mika", mood: 0.25, bio: "puyat lagi dahil sa series. sad girl films enjoyer." },
  { username: "paolo", name: "Paolo", mood: 0, bio: "Taga-organize ng movie night ng tropa. Ako rin taga-bili ng chichirya." }
];

// The 2 demo members featured on Community (only if there's room for them out of 4)
const FEATURE = ["bea", "enzo"];

// Every demo member follows ney. These also follow olise.
const FOLLOW_ALL = "ney";
const FOLLOW_SOME = "olise";
const OLISE_FANS = ["alex", "bea", "denise", "gab", "jasmine", "mika"];

// ---------------------------------------------------------------------------
// TOP 5 FAVORITES: the best films and series for each personality, from any year.
// They're also logged as rewatches with high stars. [name, year as TMDB lists it]
// ---------------------------------------------------------------------------
const FAVORITES = {
  alex: {
    film: [["The Dark Knight", 2008], ["Mad Max: Fury Road", 2015], ["Top Gun: Maverick", 2022], ["Inception", 2010], ["Avengers: Endgame", 2019]],
    series: [["Breaking Bad", 2008], ["Peaky Blinders", 2013], ["Attack on Titan", 2013], ["The Boys", 2019], ["The Last of Us", 2023]]
  },
  bea: {
    film: [["Coco", 2017], ["Up", 2009], ["Inside Out", 2015], ["La La Land", 2016], ["The Greatest Showman", 2017]],
    series: [["This Is Us", 2016], ["Crash Landing on You", 2019], ["Hometown Cha-Cha-Cha", 2021], ["Ted Lasso", 2020], ["Stranger Things", 2016]]
  },
  carlo: {
    film: [["Parasite", 2019], ["In the Mood for Love", 2000], ["Heneral Luna", 2015], ["There Will Be Blood", 2007], ["Whiplash", 2014]],
    series: [["Chernobyl", 2019], ["Succession", 2018], ["True Detective", 2014], ["Severance", 2022], ["Fargo", 2014]]
  },
  denise: {
    film: [["Hello, Love, Goodbye", 2019], ["Crazy Rich Asians", 2018], ["10 Things I Hate About You", 1999], ["That Thing Called Tadhana", 2014], ["To All the Boys I've Loved Before", 2018]],
    series: [["Bridgerton", 2020], ["Queen of Tears", 2024], ["Business Proposal", 2022], ["Gilmore Girls", 2000], ["Never Have I Ever", 2020]]
  },
  enzo: {
    film: [["Spider-Man: Into the Spider-Verse", 2018], ["Your Name.", 2016], ["Scott Pilgrim vs. the World", 2010], ["The Super Mario Bros. Movie", 2023], ["Ready Player One", 2018]],
    series: [["Arcane", 2021], ["Cyberpunk: Edgerunners", 2022], ["Fallout", 2024], ["Castlevania", 2017], ["The Last of Us", 2023]]
  },
  gab: {
    film: [["Interstellar", 2014], ["Knives Out", 2019], ["The Social Network", 2010], ["Everything Everywhere All at Once", 2022], ["The Truman Show", 1998]],
    series: [["Dark", 2017], ["Money Heist", 2017], ["Mindhunter", 2017], ["The Office", 2005], ["Squid Game", 2021]]
  },
  jasmine: {
    film: [["Spirited Away", 2001], ["Paddington 2", 2017], ["The Princess Diaries", 2001], ["Mamma Mia!", 2008], ["Little Women", 2019]],
    series: [["Friends", 1994], ["Abbott Elementary", 2021], ["Brooklyn Nine-Nine", 2013], ["Emily in Paris", 2020], ["Wednesday", 2022]]
  },
  kyle: {
    film: [["Hereditary", 2018], ["Get Out", 2017], ["Train to Busan", 2016], ["Se7en", 1995], ["The Conjuring", 2013]],
    series: [["The Haunting of Hill House", 2018], ["Kingdom", 2019], ["Midnight Mass", 2021], ["Black Mirror", 2011], ["Sweet Home", 2020]]
  },
  mika: {
    film: [["Before Sunrise", 1995], ["Eternal Sunshine of the Spotless Mind", 2004], ["Past Lives", 2023], ["Lady Bird", 2017], ["Call Me by Your Name", 2017]],
    series: [["Normal People", 2020], ["Fleabag", 2016], ["Euphoria", 2019], ["The White Lotus", 2021], ["Skins", 2007]]
  },
  paolo: {
    film: [["The Hangover", 2009], ["Kita Kita", 2017], ["Four Sisters and a Wedding", 2013], ["Jumanji: Welcome to the Jungle", 2017], ["21 Jump Street", 2012]],
    series: [["How I Met Your Mother", 2005], ["Community", 2009], ["One Piece", 2023], ["The Pitt", 2025], ["FPJ's Ang Probinsyano", 2015]]
  }
};

// ---------------------------------------------------------------------------
// REVIEWS: about 10 per member, in their own voice. s: their stars for it.
// ---------------------------------------------------------------------------
const REVIEWS = {
  alex: [
    { t: "spiderman", s: 5, text: "BRO. Naghiyawan buong IMAX. Yung action scenes pa lang, sulit na yung ticket. Opening day ulit ako next time." },
    { t: "odyssey", s: 4.5, text: "Ang laki ng scale nito, parang ang liit mo sa upuan. Mahaba pero walang boring na action. Panoorin sa IMAX, period." },
    { t: "superman", s: 4, text: "Ang saya ng Superman na to! May konting corny pero ang ganda ng fights. Si Krypto MVP." },
    { t: "sinners", s: 4.5, text: "Akala ko horror lang, pero yung last act? SOBRANG LAKAS. Ang angas ng buong second half." },
    { t: "mario", s: 3.5, text: "Okay lang, pambata talaga. Pero aaminin ko, napa-wow ako sa mga space scenes." },
    { t: "squid", s: 4, text: "Ang tension bawat laro, hindi ako makaupo nang maayos. Final season na pero intense pa rin." },
    { t: "stranger", s: 4.5, text: "Parang blockbuster bawat episode ng final season. Yung huling laban? Goosebumps, pare." },
    { t: "boys", s: 5, text: "Pinaka-brutal at pinaka-satisfying na finale. Si Butcher pa rin ang hari. Walang pakundangan, gusto ko yan." },
    { t: "fallout", s: 4.5, text: "Ang angas ng world, tapos ang daming action na weird pero astig. Season 3 na agad please." },
    { t: "tlou", s: 4, text: "Mas mabigat kesa season 1. Konti yung action pero pag meron, ang lakas ng tama." }
  ],
  bea: [
    { t: "toystory", s: 5, text: "Pumasok ako ng sinehan na okay, lumabas akong mugto ang mata. 😭 Pixar bakit niyo ako ginaganito." },
    { t: "zootopia", s: 4.5, text: "Ang cute ni Judy at Nick, tapos may lesson pa rin na tumama sakin. Tawa at iyak, solid." },
    { t: "wicked", s: 4.5, text: "Yung friendship nila ang pinakamaganda dito. Iyak ako sa huling kanta, walang hiya-hiya. 🥹" },
    { t: "kpop", s: 4.5, text: "Hindi ko inakalang iiyak ako sa animated K-pop movie pero eto na ako. Ang ganda ng message tungkol sa sarili." },
    { t: "prada", s: 3.5, text: "Na-miss ko sila! Ang saya pero hindi masyadong tumagos sa puso ko gaya ng una." },
    { t: "stranger", s: 5, text: "Ilang taon ko silang sinamahan. Yung goodbye nila, para akong nagpaalam sa barkada ko. 😭" },
    { t: "tlou", s: 4.5, text: "Bakit ganito kasakit. Nanonood ako habang yakap yakap ko yung unan. Ang galing ng acting." },
    { t: "bridgerton", s: 4, text: "Kilig na kilig pero may parts na napaiyak din ako. Ang ganda ng costumes!" },
    { t: "wednesday", s: 3.5, text: "Cute naman at ang ganda ng outfits, pero mas gusto ko yung mga mas emotional na show." },
    { t: "pitt", s: 4.5, text: "Hindi ko kinaya yung ibang episodes. Ang bigat pero ang ganda. Saludo sa mga nurse at doctor. 🥺" }
  ],
  carlo: [
    { t: "sinners", s: 4.5, text: "Pinakamagandang pelikula ng 2025 for me. Yung music sequence, isang take ng purong cinema. Ganyan dapat ang genre film." },
    { t: "odyssey", s: 4, text: "Technically superb, lalo na yung sound design at practical effects. Pero may mga dialogue scenes na parang nagmamadali." },
    { t: "superman", s: 3, text: "Masaya pero sobrang siksik. Parang tatlong pelikula ang pinagsama. Mas maganda sana kung may space huminga." },
    { t: "spiderman", s: 3.5, text: "Crowd-pleaser, walang duda. Pero sa likod ng fan service, medyo safe ang direction." },
    { t: "wicked", s: 3, text: "Malakas ang performances, pero halatang hinati lang yung kwento. Mas mahina ang structure kumpara sa part 1." },
    { t: "lotus", s: 4.5, text: "Ang galing ng writing. Bawat character may sariling bulok na sikreto. Satire na hindi preachy." },
    { t: "euphoria", s: 3.5, text: "Maganda pa rin ang cinematography, pero parang mas inuna ang style kaysa sa kwento this season." },
    { t: "pitt", s: 4.5, text: "Realistic, tight at walang sinasayang na eksena. Bihira ang drama na ganito ka-disiplinado." },
    { t: "squid", s: 3, text: "Ang lakas pa rin ng production, pero yung writing ng final season ay paulit-ulit at predictable." },
    { t: "boys", s: 3.5, text: "Matapang pa rin ang satire, pero minsan ang gore na lang ang punchline." }
  ],
  denise: [
    { t: "bridgerton", s: 5, text: "BEH. Yung slow burn ngayong season?? Sumigaw ako sa unan. Ship na ship ko sila. 💌" },
    { t: "prada", s: 4.5, text: "Ang ganda ng outfits, ang witty ng lines, at yung kilig moments? Iconic pa rin hanggang ngayon." },
    { t: "wicked", s: 4, text: "Hindi siya romcom pero yung romance subplot, kinilig ako. Tapos yung vocals, grabe." },
    { t: "kpop", s: 4.5, text: "Okay hindi ko inexpect na kikiligin ako sa animated movie. Yung isang duet nila, replay ko araw-araw." },
    { t: "zootopia", s: 4, text: "Nick at Judy pa rin ang pinaka-underrated na love team. Kahit hindi official, ship ko pa rin." },
    { t: "toystory", s: 3.5, text: "Cute at nakakatuwa, pero hindi ako masyadong naiyak gaya ng iba. Siguro dahil walang love team. 😅" },
    { t: "wednesday", s: 4, text: "Si Wednesday at yung mga awkward na kilig moments niya, ang cute! Sana may love interest pa next season." },
    { t: "euphoria", s: 3.5, text: "Ang ganda ng makeup at outfits pero ang bigat ng kwento. Hindi ko siya ma-binge ng isang upuan." },
    { t: "lotus", s: 3.5, text: "Ang ganda ng Thailand! Pero yung mga couples dito, red flag lahat. Nakaka-stress haha." },
    { t: "stranger", s: 4, text: "Mas inabangan ko yung mga ships kesa sa monsters, honestly. Masaya ako sa ending nila. 🥹" }
  ],
  enzo: [
    { t: "mario", s: 5, text: "Bilang Nintendo kid, iyak-tawa ako sa mga easter egg. Bawat eksena parang level. 10/10 would replay." },
    { t: "spiderman", s: 4.5, text: "Yung action, parang boss fight na naka-hard mode. Ang angas. Babalikan ko sa sinehan kasama tropa." },
    { t: "kpop", s: 5, text: "Yung fight choreography plus music? Parang rhythm game na pelikula. GG sa animators." },
    { t: "superman", s: 4, text: "Solid na power fantasy. Para akong nanonood ng cutscene na hindi ko ma-skip, in a good way." },
    { t: "zootopia", s: 4, text: "Ang ganda ng world-building, ang daming detalye sa background. Gusto ko ng open-world game nito." },
    { t: "fallout", s: 5, text: "Ito na yung pinakamagandang video game adaptation, walang kontra. Ramdam mo yung mga quest." },
    { t: "tlou", s: 4.5, text: "Kahit alam ko na yung kwento sa laro, nasaktan pa rin ako. Faithful pero may sariling puso." },
    { t: "squid", s: 4, text: "Parang survival game na may pinakamataas na difficulty. Stressful pero hindi ko mabitawan." },
    { t: "boys", s: 4, text: "Chaotic at brutal, parang naka-cheat code lahat ng villains. Satisfying yung final boss." },
    { t: "stranger", s: 4.5, text: "Yung final season parang raid sa MMO, buong party magkakasama. Ang ganda ng send-off." }
  ],
  gab: [
    { t: "squid", s: 4, text: "Binge ko in one night. Hindi ako natulog. Worth it naman." },
    { t: "pitt", s: 5, text: "Pinakamagandang na-binge ko ngayong taon. Isang shift, isang season. Galing." },
    { t: "lotus", s: 4, text: "Slow burn, pero pag tumakbo na, tuloy-tuloy. Ang ganda ng opening song." },
    { t: "fallout", s: 4.5, text: "Akala ko pang-gamer lang. Hindi pala. Tinapos ko in two nights." },
    { t: "boys", s: 4, text: "Medyo humina sa gitna, pero sulit yung ending. Mapapa-binge ka pa rin." },
    { t: "wednesday", s: 3.5, text: "Okay lang. Na-binge ko, pero hindi ko na maalala yung kalahati." },
    { t: "odyssey", s: 4, text: "Hindi ako sanay sa 3 hours na walang pause button. Pero maganda. Talagang maganda." },
    { t: "sinners", s: 4, text: "Hindi ko inexpect yung direction ng kwento. In a good way. Ang ganda ng music." },
    { t: "prada", s: 3, text: "Pinanood ko kasi gusto ng kapatid ko. Okay lang. May mga nakakatawang lines." },
    { t: "mario", s: 3.5, text: "Simple, colorful, masaya. Hindi ko kailangang mag-isip. Minsan yun lang kailangan mo." }
  ],
  jasmine: [
    { t: "zootopia", s: 5, text: "Pinakamagandang comfort movie ng taon ✨ Cute, funny at ang ganda ng colors. Rewatch value 100%." },
    { t: "toystory", s: 4.5, text: "Parang yakap sa puso 🧸 Nakakaiyak pero yung masarap na iyak, alam niyo yun?" },
    { t: "prada", s: 4.5, text: "Yung OUTFITS 😍 Pinause ko para tingnan bawat look. Sobrang fun at chic." },
    { t: "kpop", s: 5, text: "Bawat panood ko, sumasaya ako. Kumakanta kami ng kapatid ko sa kotse araw-araw ✨" },
    { t: "wicked", s: 4, text: "Ang gaganda ng costumes at sets, parang fairytale. Medyo mabigat pero maganda pa rin 💚🩷" },
    { t: "wednesday", s: 4.5, text: "Cozy creepy vibes ✨ Perfect sa maulan na gabi with blanket at hot choco." },
    { t: "bridgerton", s: 4.5, text: "Pang-Sunday afternoon na pampagaan ng loob. Ang ganda ng dresses at ng music 🌸" },
    { t: "stranger", s: 4, text: "Medyo nakakatakot para sakin pero mahal ko yung friendship nila. Bittersweet ending 🥲" },
    { t: "lotus", s: 3.5, text: "Ang ganda ng resort, gusto ko tumira dun. Pero ang toxic ng mga tao haha 🌴" },
    { t: "pitt", s: 3, text: "Masyadong stressful para sakin 😅 Ang galing ng acting pero hindi ito comfort watch." }
  ],
  kyle: [
    { t: "sinners", s: 4.5, text: "Finally, horror na may utak at may puso. Hindi siya jump scare galore, pero kinabahan ako buong second half." },
    { t: "squid", s: 4, text: "Mas nakakatakot pa to sa horror films. Yung tension bawat laro, hindi ako makahinga." },
    { t: "tlou", s: 4, text: "Konti lang yung infected pero pag lumabas, todo kaba. Yung tunay na halimaw, yung mga tao." },
    { t: "euphoria", s: 3, text: "Hindi ko genre pero pinanood ko. Maganda ang visuals pero sobrang bagal para sakin." },
    { t: "boys", s: 4, text: "Hindi horror pero mas madugo pa sa karamihan ng horror films. Respeto." },
    { t: "fallout", s: 4, text: "Yung mga creatures at yung vaults, may creepy factor. Mas nakakatakot sana kung mas dark." },
    { t: "odyssey", s: 4, text: "May mga sequence dito na mas nakakatakot pa sa horror. Yung mga halimaw sa dagat, sakit sa dibdib." },
    { t: "spiderman", s: 3, text: "Masaya pero predictable. Walang tension, alam mo na kung paano matatapos." },
    { t: "toystory", s: 3, text: "Cute naman. Pero kahit ano pang gawin nila, hindi ako iiyak. Siguro." },
    { t: "mario", s: 2.5, text: "Sinamahan ko lang pamangkin ko. Makulay at maingay. Hindi para sakin." }
  ],
  mika: [
    { t: "euphoria", s: 5, text: "3am na at hindi pa rin ako makatulog pagkatapos ng final episode. ang ganda pa rin ng lahat ng frame." },
    { t: "lotus", s: 4.5, text: "binge ko buong season kahit may pasok kinabukasan. worth it yung eyebags. ang galing ng writing." },
    { t: "tlou", s: 4.5, text: "hindi ako okay pagkatapos. ilang araw ko pang inisip. ganito dapat ang sad tv." },
    { t: "bridgerton", s: 3.5, text: "kilig naman pero parang hindi na kasing intense ng dati. comfort pa rin naman." },
    { t: "pitt", s: 4.5, text: "napuyat ako dahil sa 'isang episode pa'. ang realistic at ang sakit sa dibdib minsan." },
    { t: "wicked", s: 4, text: "pinakinggan ko yung soundtrack habang naglalakad pauwi at umiyak ako ulit. yun lang." },
    { t: "toystory", s: 4.5, text: "akala ko immune na ako sa pixar. hindi pala. iyak sa sinehan, iyak sa jeep pauwi." },
    { t: "odyssey", s: 4, text: "ang ganda ng visuals, may mga shots na gusto kong gawing wallpaper. medyo mahaba lang." },
    { t: "kpop", s: 4, text: "pang-good mood. pero yung isang kanta tungkol sa pagtanggap sa sarili? medyo tinamaan ako." },
    { t: "superman", s: 3.5, text: "masaya, colorful, hopeful. minsan kailangan mo rin ng ganitong pelikula kahit sad girl ka." }
  ],
  paolo: [
    { t: "spiderman", s: 5, text: "Labing-isa kaming tropa na nanood nito. Lahat sumigaw sa parehong eksena. Ganyan dapat ang sinehan." },
    { t: "mario", s: 4.5, text: "Perfect pang-movie night kasama tropa at mga pamangkin. Walang nainip, lahat masaya." },
    { t: "superman", s: 4, text: "Pinagtalunan namin to pagkatapos. Sabi ng iba overrated, sabi ko solid. Ako tama haha." },
    { t: "zootopia", s: 4, text: "Pinanood namin ng pamilya. Tawang-tawa yung Lola ko kay Flash ulit." },
    { t: "sinners", s: 4, text: "Hindi ko pinilit ang tropa dito, pero lahat sila nag-thank you pagkatapos." },
    { t: "squid", s: 4, text: "Nag-watch party kami bawat Biyernes. Nagpustahan pa kami kung sino mananalo." },
    { t: "wednesday", s: 3.5, text: "Pinanood ko dahil sa kapatid ko. Okay naman. Ginaya nila yung sayaw ulit." },
    { t: "fallout", s: 4.5, text: "Ni-recommend ko sa GC at lahat na-hook. Proud ako dito." },
    { t: "euphoria", s: 3, text: "Hindi pang-tropa night. Masyadong mabigat. Pinanood ko mag-isa at medyo nalungkot ako." },
    { t: "bridgerton", s: 3.5, text: "Napilitan ako ng girlfriend ko. Fine, kinilig ako ng konti. Huwag niyo sasabihin." }
  ]
};

// Replies each member leaves on reviews and lists, in their own voice
const COMMENTS = {
  alex: ["SAME BRO 🔥", "Tara IMAX ulit!", "Underrated take to ah"],
  bea: ["Umiyak din ako dito 😭", "Ang ganda ng sinabi mo 🥹", "Huhu same feels"],
  carlo: ["Patas na review. Agree ako.", "Medyo mataas pero respeto.", "Ganda ng point mo sa pacing."],
  denise: ["Beh kinilig din ako 💌", "Ship ko rin sila!!", "Ang ganda ng list mo beh"],
  enzo: ["GG review 🎮", "10/10 would read again", "Boss fight talaga yung part na yun"],
  gab: ["Binge ko na to mamaya", "Same, napuyat din ako", "Sige, isang episode lang"],
  jasmine: ["Sameee ✨", "Sinave ko na to 🥰", "Comfort watch ko rin to!"],
  kyle: ["Hindi ako natakot (natakot ako)", "Medyo mataas stars mo haha", "Fair."],
  mika: ["3am na pero same", "tinamaan ako dito", "ganda ng list, sinave ko"],
  paolo: ["Movie night natin to next week!", "Ni-share ko na sa GC", "Tropa approved ✅"]
};

// ---------------------------------------------------------------------------
// ONE LIST PER MEMBER (items: keys of the 20 titles or names of favorites; "top10" = their 10 highest)
// ---------------------------------------------------------------------------
const LISTS = {
  alex: {
    name: "Pang-IMAX o Wag Na Lang",
    description: "Mga pelikulang pinanood ko sa pinakamalaking screen na kaya ko. Wala akong pinagsisihan.",
    items: ["The Dark Knight", "Mad Max: Fury Road", "Top Gun: Maverick", "spiderman", "odyssey", "Inception", "superman", "sinners", "Avengers: Endgame"]
  },
  bea: {
    name: "Mga Pelikulang Nagpaiyak Sakin (Ranked by Gaano Kalala)",
    description: "Magdala ng tissue. Seryoso ako. Ang #1 ay iniyakan ko nang tatlong araw. 😭",
    items: ["Coco", "Up", "toystory", "Inside Out", "wicked", "La La Land", "zootopia", "kpop"]
  },
  carlo: {
    name: "Hindi Lahat ng Sikat ay Maganda (Pero Ito, Oo)",
    description: "Mga pelikulang pasado sa strikto kong standards. Kung wala dito ang paborito mo, pasensya na.",
    items: ["Parasite", "In the Mood for Love", "Heneral Luna", "sinners", "There Will Be Blood", "Whiplash", "odyssey"]
  },
  denise: {
    name: "Para sa mga Single na Umaasa Pa Rin 💌",
    description: "Slow burn, enemies to lovers, at mga love team na hindi ko maka-move on.",
    items: ["Hello, Love, Goodbye", "That Thing Called Tadhana", "Crazy Rich Asians", "10 Things I Hate About You", "bridgerton", "prada", "To All the Boys I've Loved Before"]
  },
  enzo: {
    name: "Mga Pelikulang Parang Cutscene (In a Good Way)",
    description: "Para sa mga gamer na gusto ng pelikula na may boss fight, easter eggs at magandang soundtrack.",
    items: ["Spider-Man: Into the Spider-Verse", "mario", "kpop", "Your Name.", "Scott Pilgrim vs. the World", "spiderman", "The Super Mario Bros. Movie"]
  },
  gab: {
    name: "Isang Episode Lang Daw",
    description: "Mga series na sumira sa sleep schedule ko. Ranked by kung anong oras na nung natapos ko.",
    items: ["pitt", "Dark", "squid", "fallout", "Money Heist", "lotus", "Mindhunter", "boys"]
  },
  jasmine: {
    name: "Pang-Sunday Reset ✨",
    description: "Kumot, iced coffee, at isa sa mga ito. Garantisadong gagaan ang loob mo. ☕🌸",
    items: ["Spirited Away", "Paddington 2", "zootopia", "The Princess Diaries", "prada", "Mamma Mia!", "toystory", "kpop"]
  },
  kyle: {
    name: "Kung Matapang Ka, Panoorin Mo 'to Mag-isa",
    description: "Patay ang ilaw, naka-headphones. Kung hindi ka natakot, sinungaling ka (tulad ko).",
    items: ["Hereditary", "Get Out", "Train to Busan", "sinners", "Se7en", "The Conjuring", "tlou", "squid"]
  },
  mika: {
    name: "3AM Thoughts Starter Pack",
    description: "mga pinapanood ko pag hindi ako makatulog at gusto kong maramdaman ang lahat.",
    items: ["Before Sunrise", "Past Lives", "Eternal Sunshine of the Spotless Mind", "euphoria", "Lady Bird", "lotus", "Call Me by Your Name"]
  },
  paolo: {
    name: "Tropa Approved: Pang-Movie Night sa Bahay",
    description: "Na-test na sa tropa namin. Walang nakatulog, lahat tumawa, may konting nag-away kung sino magbabayad ng pizza.",
    items: ["The Hangover", "Kita Kita", "Four Sisters and a Wedding", "spiderman", "21 Jump Street", "mario", "Jumanji: Welcome to the Jungle", "zootopia"]
  }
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

const pad = (n) => String(n).padStart(2, "0");

// "2026-03-14 19:42:00", a random time on a day between from and to (YYYY-MM-DD)
function randomMoment(from, to) {
  const start = new Date(`${from}T00:00:00`).getTime();
  const end = Math.max(start, new Date(`${to}T00:00:00`).getTime());
  const day = new Date(start + random() * (end - start));
  const hour = 9 + Math.floor(random() * 14);
  const minute = Math.floor(random() * 60);
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())} ${pad(hour)}:${pad(minute)}:00`;
}

// A moment a little after another one (up to `days` later, never after today)
function later(moment, days, today) {
  const date = moment.slice(0, 10);
  const until = new Date(new Date(`${date}T00:00:00`).getTime() + days * 86400000);
  const last = `${until.getFullYear()}-${pad(until.getMonth() + 1)}-${pad(until.getDate())}`;
  return randomMoment(date, last > today ? today : last);
}

// Finds a title on TMDB by name and year, saves it, and returns our title row (null if not found)
const loaded = {};
async function loadTitle(name, year, mediaType) {
  const cacheKey = `${mediaType}:${name}:${year}`;
  if (cacheKey in loaded) return loaded[cacheKey];

  const path = mediaType === "movie" ? "search/movie" : "search/tv";
  const yearKey = mediaType === "movie" ? "primary_release_year" : "first_air_date_year";
  let data = await tmdb(path, { query: name, [yearKey]: year, include_adult: "false" });

  // Some titles are listed a year off on TMDB, so try again without the year
  if (!(data.results || []).some((result) => result.poster_path)) {
    data = await tmdb(path, { query: name, include_adult: "false" });
  }

  const results = (data.results || []).filter((result) => result.poster_path);
  const exact = results.find((result) => (result.title || result.name || "").toLowerCase() === name.toLowerCase());
  const found = exact || results[0];

  if (!found) {
    loaded[cacheKey] = null;
    return null;
  }

  await saveItems([found], mediaType);

  const type = mediaType === "movie" ? "film" : "series";
  const [rows] = await db.query("SELECT * FROM titles WHERE tmdb_id = ? AND type = ?", [found.id, type]);
  rows[0].releaseDate = found.release_date || found.first_air_date || `${year}-01-01`;
  loaded[cacheKey] = rows[0];
  return rows[0];
}

// ---------------------------------------------------------------------------
// MAIN
// ---------------------------------------------------------------------------
async function removeDemo() {
  const [result] = await db.query("DELETE FROM users WHERE email LIKE ?", [`%${DEMO_DOMAIN}`]);
  return result.affectedRows;
}

async function main() {
  if (process.argv.includes("--reset")) {
    console.log(`Removed ${await removeDemo()} demo members and everything they made.`);
    return;
  }

  // Running it again replaces the old demo members
  const removed = await removeDemo();
  if (removed > 0) console.log(`Replaced the ${removed} old demo members.`);

  // The demo data covers the week before launch: members join on Nov 27-28, everything ends on Dec 3
  const today = "2026-12-03";
  console.log(`Using the database at ${process.env.DB_HOST}`);

  // 1. The 20 titles everyone logs
  console.log("Loading the 20 titles from TMDB...");
  const shows = [];
  for (const item of [...FILMS, ...SERIES]) {
    const row = await loadTitle(item.name, item.year, FILMS.includes(item) ? "movie" : "tv");
    const watchedFrom = item.watched || (row && row.releaseDate);

    if (!row) {
      console.log(`  Not found on TMDB, skipped: ${item.name}`);
    } else if (watchedFrom > today) {
      console.log(`  Not out yet, skipped: ${item.name}`);
    } else {
      shows.push({ ...row, key: item.key, watchedFrom });
      console.log(`  ${row.title} (${row.year})`);
    }
  }
  const byKey = Object.fromEntries(shows.map((title) => [title.key, title]));

  // 2. Everyone's favorites, from any year
  console.log("Loading everyone's favorites from TMDB...");
  const favoritesOf = {};
  for (const [username, picks] of Object.entries(FAVORITES)) {
    favoritesOf[username] = { film: [], series: [] };
    for (const kind of ["film", "series"]) {
      for (const [name, year] of picks[kind]) {
        const row = await loadTitle(name, year, kind === "film" ? "movie" : "tv");
        if (row) {
          favoritesOf[username][kind].push({ ...row, pickedAs: name });
        } else {
          console.log(`  Not found on TMDB, skipped: ${name}`);
        }
      }
    }
  }

  // 3. The 10 members
  console.log("Making the 10 demo members...");
  const members = [];
  for (const member of MEMBERS) {
    const [taken] = await db.query("SELECT id FROM users WHERE username = ?", [member.username]);
    if (taken.length > 0) {
      console.log(`  Username "${member.username}" is already used by someone else, skipped.`);
      continue;
    }

    const hash = await bcrypt.hash(`${member.name}@pelikulog`, 10);
    const joined = randomMoment("2026-11-27", "2026-11-28");
    const [result] = await db.query(
      `INSERT INTO users (username, email, password_hash, display_name, bio, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [member.username, `${member.username}${DEMO_DOMAIN}`, hash, member.name, member.bio, joined]
    );
    members.push({ ...member, id: result.insertId, joinedDay: joined.slice(0, 10) });
  }

  // 4. Logs: all 20 for everyone. Reviewed titles use the review's stars; the rest start
  //    from TMDB's score out of 10 turned into stars, moved by the member's mood.
  console.log("Logging, rating and reviewing...");
  const reviewIds = [];
  const ratingsOf = {};
  let logCount = 0;

  for (const member of members) {
    const myReviews = Object.fromEntries((REVIEWS[member.username] || []).map((review) => [review.t, review]));
    ratingsOf[member.username] = {};

    for (const title of shows) {
      const review = myReviews[title.key];
      const base = title.tmdb_rating ? Number(title.tmdb_rating) / 2 : 3.5;
      const rating = review ? review.s : stars(base + member.mood + pick([-0.5, 0, 0, 0.5]));
      const from = title.watchedFrom > member.joinedDay ? title.watchedFrom : member.joinedDay;
      const moment = randomMoment(from, today);
      ratingsOf[member.username][title.key] = rating;

      await db.query(
        `INSERT INTO diary_entries (user_id, title_id, status, rating, watched_on, created_at, updated_at)
         VALUES (?, ?, 'completed', ?, ?, ?, ?)`,
        [member.id, title.id, rating, moment.slice(0, 10), moment, moment]
      );
      logCount += 1;

      if (review) {
        const posted = later(moment, 1, today);
        const [result] = await db.query(
          `INSERT INTO reviews (user_id, title_id, rating, body, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [member.id, title.id, review.s, review.text, posted, posted]
        );
        reviewIds.push({ id: result.insertId, author: member, posted });
      }

      // Liked titles: everything rated 4.5 or more, and some of the 4s
      if (rating >= 4.5 || (rating === 4 && random() < 0.3)) {
        await db.query("INSERT INTO title_likes (user_id, title_id, created_at) VALUES (?, ?, ?)", [member.id, title.id, moment]);
      }
    }
  }

  // 5. Favorites: their top 5 films and series, also logged as rewatches with high stars
  console.log("Saving favorites...");
  const byFavoriteName = {};
  for (const member of members) {
    const loggedIds = new Set(shows.map((title) => title.id));

    for (const kind of ["film", "series"]) {
      const picks = favoritesOf[member.username][kind].slice(0, 5);

      for (let i = 0; i < picks.length; i++) {
        const title = picks[i];
        byFavoriteName[title.pickedAs] = title;

        await db.query(
          "INSERT INTO favorites (user_id, kind, position, title_id, created_at) VALUES (?, ?, ?, ?, ?)",
          [member.id, kind, i + 1, title.id, randomMoment(member.joinedDay, today)]
        );

        // Favorites they haven't logged yet: a rewatch this year, 4.5 or 5 stars, liked
        if (!loggedIds.has(title.id)) {
          loggedIds.add(title.id);
          const moment = randomMoment(member.joinedDay, today);
          const rating = i < 3 ? 5 : pick([4.5, 5]);

          await db.query(
            `INSERT INTO diary_entries (user_id, title_id, status, rating, watched_on, created_at, updated_at)
             VALUES (?, ?, 'completed', ?, ?, ?, ?)`,
            [member.id, title.id, rating, moment.slice(0, 10), moment, moment]
          );
          await db.query("INSERT IGNORE INTO title_likes (user_id, title_id, created_at) VALUES (?, ?, ?)", [member.id, title.id, moment]);
          logCount += 1;
        } else {
          // Already logged as one of the 20: make sure it's liked
          await db.query("INSERT IGNORE INTO title_likes (user_id, title_id) VALUES (?, ?)", [member.id, title.id]);
        }
      }
    }
  }

  // 6. One list each
  console.log("Making the lists...");
  const listIds = [];
  for (const member of members) {
    const plan = LISTS[member.username];
    if (!plan) continue;

    const items = plan.items
      .map((item) => byKey[item] || byFavoriteName[item])
      .filter(Boolean)
      .filter((title, i, list) => list.findIndex((other) => other.id === title.id) === i);
    const made = randomMoment("2026-12-01", today);

    const [result] = await db.query(
      "INSERT INTO lists (user_id, name, description, is_public, created_at) VALUES (?, ?, ?, TRUE, ?)",
      [member.id, plan.name, plan.description, made]
    );
    for (let i = 0; i < items.length; i++) {
      await db.query("INSERT INTO list_items (list_id, title_id, position) VALUES (?, ?, ?)", [result.insertId, items[i].id, i + 1]);
    }
    listIds.push({ id: result.insertId, author: member, made });
  }

  // 7. Follows: everyone follows ney, some follow olise, and each follows 3 to 5 other demo members
  console.log("Following, liking and commenting...");
  const [special] = await db.query(
    "SELECT id, username FROM users WHERE LOWER(username) IN (?, ?)",
    [FOLLOW_ALL, FOLLOW_SOME]
  );
  const ney = special.find((user) => user.username.toLowerCase() === FOLLOW_ALL);
  const olise = special.find((user) => user.username.toLowerCase() === FOLLOW_SOME);

  for (const member of members) {
    const follows = new Set();
    if (ney) follows.add(ney.id);
    if (olise && OLISE_FANS.includes(member.username)) follows.add(olise.id);
    shuffle(members.filter((other) => other.id !== member.id))
      .slice(0, 3 + Math.floor(random() * 3))
      .forEach((other) => follows.add(other.id));

    for (const followingId of follows) {
      await db.query("INSERT IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)", [
        member.id, followingId, randomMoment(member.joinedDay, today)
      ]);
    }
  }
  if (!ney) console.log(`  No account with the username "${FOLLOW_ALL}" was found, so nobody followed it.`);
  if (!olise) console.log(`  No account with the username "${FOLLOW_SOME}" was found, so nobody followed it.`);

  // 8. Likes and comments on reviews (each member comments in their own voice)
  for (const review of reviewIds) {
    const others = members.filter((member) => member.id !== review.author.id);
    const fans = shuffle(others).slice(0, Math.floor(random() * 6));
    for (const fan of fans) {
      await db.query("INSERT INTO likes (user_id, review_id, created_at) VALUES (?, ?, ?)", [fan.id, review.id, later(review.posted, 5, today)]);
    }
    if (random() < 0.3) {
      const commenter = pick(others);
      await db.query("INSERT INTO comments (review_id, user_id, body, created_at) VALUES (?, ?, ?, ?)", [
        review.id, commenter.id, pick(COMMENTS[commenter.username]), later(review.posted, 3, today)
      ]);
    }
  }

  // 9. Likes, saves and comments on lists
  for (const list of listIds) {
    const others = members.filter((member) => member.id !== list.author.id);
    const fans = shuffle(others).slice(0, 2 + Math.floor(random() * 5));
    for (const fan of fans) {
      await db.query("INSERT INTO list_likes (user_id, list_id, created_at) VALUES (?, ?, ?)", [fan.id, list.id, later(list.made, 7, today)]);
      if (random() < 0.4) {
        await db.query("INSERT INTO list_saves (user_id, list_id, created_at) VALUES (?, ?, ?)", [fan.id, list.id, later(list.made, 7, today)]);
      }
    }
    if (random() < 0.7) {
      const commenter = pick(others);
      await db.query("INSERT INTO list_comments (list_id, user_id, body, created_at) VALUES (?, ?, ?, ?)", [
        list.id, commenter.id, pick(COMMENTS[commenter.username]), later(list.made, 5, today)
      ]);
    }
  }

  // 10. Feature 2 demo members on Community, if there's room (4 at most)
  const [taken] = await db.query("SELECT featured_rank FROM users WHERE featured_rank IS NOT NULL");
  const used = new Set(taken.map((row) => row.featured_rank));
  const freeRanks = [1, 2, 3, 4].filter((rank) => !used.has(rank));
  const toFeature = FEATURE.map((username) => members.find((member) => member.username === username))
    .filter(Boolean)
    .slice(0, freeRanks.length);
  for (let i = 0; i < toFeature.length; i++) {
    await db.query("UPDATE users SET is_featured = 1, featured_rank = ? WHERE id = ?", [freeRanks[i], toFeature[i].id]);
  }

  console.log("");
  console.log(`Done: ${members.length} members, ${shows.length} titles, ${logCount} logs, ${reviewIds.length} reviews, ${listIds.length} lists.`);
  if (toFeature.length > 0) console.log(`Featured on Community: ${toFeature.map((m) => m.name).join(", ")}`);
  console.log("Log in as any of them with the username and Name@pelikulog, e.g. alex / Alex@pelikulog.");
}

main()
  .catch((error) => {
    console.error("Could not add the demo data:", error.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
