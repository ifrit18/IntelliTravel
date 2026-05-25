/**
 * src/db/seed.js
 * Inserts demo data only if the packages table is empty.
 * Safe to call on every startup (idempotent).
 */
const { getDb } = require('./index');

const DEMO_PACKAGES = [
    {
        title: 'City Break Romantic în Orașul Luminilor',
        destination: 'Paris, Franța',
        agency: 'EuroTours',
        type: 'City Break',
        price: 450,
        nights: 3,
        status: 'active',
        subscription: 'Guest',
        views: 1204,
        image: '../assets/paris_package_1776921612653.png',
        facilities: JSON.stringify(['✈ Zbor inclus', '🏨 Hotel 4★', '🍽 Mic dejun']),
        description: 'Descoperă magicul Paris într-un city break de 3 nopți. Sejur la un hotel de 4 stele în inima orașului, vizite la Turnul Eiffel, Luvru și Montmartre.',
    },
    {
        title: 'Aventura Cyberpunk și Tradiție Niponă',
        destination: 'Tokyo, Japonia',
        agency: 'AsiaExplore',
        type: 'Aventură',
        price: 1850,
        nights: 10,
        status: 'active',
        subscription: 'Basic',
        views: 980,
        image: '../assets/tokyo_package_1776921627885.png',
        facilities: JSON.stringify(['✈ Zbor inclus', '🏨 Hotel 5★', '🗺 Ghid local']),
        description: 'Un amestec fascinant între ultramodernul Tokyo și tradițiile milenare ale Japoniei. Vizitezi Akihabara, templele Asakusa și Muntele Fuji.',
    },
    {
        title: 'Relaxare Totală în Bungalow-uri pe Apă',
        destination: 'Male, Maldive',
        agency: 'LuxuryEscapes',
        type: 'Relaxare',
        price: 2400,
        nights: 7,
        status: 'active',
        subscription: 'Premium',
        views: 740,
        image: '../assets/maldives_package_1776921644123.png',
        facilities: JSON.stringify(['✈ Zbor inclus', '🏝 Bungalow Apă', '🍽 All Inclusive']),
        description: 'Paradisul absolut în Oceanul Indian. Bungalow-uri luxoase direct pe apă, plaje de nisip alb și snorkeling printre recifuri de corali.',
    },
    {
        title: 'Escapadă Romantică în Insula Zeilor',
        destination: 'Bali, Indonezia',
        agency: 'AsiaExplore',
        type: 'Relaxare',
        price: 1200,
        nights: 8,
        status: 'active',
        subscription: 'Basic',
        views: 1050,
        image: '../assets/bali_package.png',
        facilities: JSON.stringify(['✈ Zbor inclus', '🏨 Hotel 5★', '🍽 Mic dejun', '🗺 Ghid local']),
        description: 'Bali, insula spiritelor și a templelor. Terasele de orez din Tegallalang, templele Uluwatu și plajele din Seminyak.',
    },
    {
        title: 'Apusuri de Soare pe Insula Albastră',
        destination: 'Santorini, Grecia',
        agency: 'MedTours',
        type: 'Luxury',
        price: 1650,
        nights: 6,
        status: 'active',
        subscription: 'Premium',
        views: 567,
        image: '../assets/santorini_package.png',
        facilities: JSON.stringify(['✈ Zbor inclus', '🏨 Hotel 5★', '🍽 All Inclusive']),
        description: 'Santorini cu falezeele alb-albastre și cele mai spectaculoase apusuri din lume. Hotel de lux cu piscină infinity și degustare de vinuri.',
    },
    {
        title: 'Big Apple: Energie Pură și Skyline Iconic',
        destination: 'New York, SUA',
        agency: 'WorldWide Travel',
        type: 'City Break',
        price: 2100,
        nights: 7,
        status: 'active',
        subscription: 'Basic',
        views: 430,
        image: '../assets/new_york_package.png',
        facilities: JSON.stringify(['✈ Zbor inclus', '🏨 Hotel 4★', '🗺 Ghid local']),
        description: 'Times Square, Central Park, Statua Libertății și Broadway. 7 nopți în inima Manhattan-ului cu ghid local inclus.',
    },
    {
        title: 'Safari African — Aventura Vieții',
        destination: 'Nairobi, Kenya',
        agency: 'AfricaWild',
        type: 'Aventură',
        price: 3200,
        nights: 9,
        status: 'active',
        subscription: 'Premium',
        views: 318,
        image: '../assets/paris_package_1776921612653.png',
        facilities: JSON.stringify(['✈ Zbor inclus', '🗺 Ghid local', '🍽 All Inclusive']),
        description: 'Safari în Parcul Național Masai Mara, vizita comunităților Masai, nopți în lodge-uri de lux sub cerul Africii.',
    },
    {
        title: 'Praga Medievală — Bijuteria Europei Centrale',
        destination: 'Praga, Cehia',
        agency: 'EuroTours',
        type: 'Cultural',
        price: 380,
        nights: 4,
        status: 'active',
        subscription: 'Guest',
        views: 892,
        image: '../assets/tokyo_package_1776921627885.png',
        facilities: JSON.stringify(['✈ Zbor inclus', '🏨 Hotel 4★', '🍽 Mic dejun']),
        description: 'Castelul Hradčany, Podul Carol, Orașul Vechi și Orlogiu Astronomic — Praga medievală la un preț accesibil.',
    },
    {
        title: 'Thailanda — Țara Surâsului',
        destination: 'Bangkok & Phuket, Thailanda',
        agency: 'AsiaExplore',
        type: 'Aventură',
        price: 1400,
        nights: 12,
        status: 'active',
        subscription: 'Basic',
        views: 610,
        image: '../assets/maldives_package_1776921644123.png',
        facilities: JSON.stringify(['✈ Zbor inclus', '🏨 Hotel 4★', '🗺 Ghid local', '🚗 Transfer inclus']),
        description: 'Bangkok cu templele aurite și vibranta viață de noapte, urmat de relaxare pe plajele paradisiace din Phuket.',
    },
];

function runSeed() {
    const db = getDb();

    const count = db.prepare('SELECT COUNT(*) as c FROM packages').get();
    if (count.c > 0) {
        console.log('[DB] Seed skipped — packages table already has data.');
        return;
    }

    const insert = db.prepare(`
        INSERT INTO packages (title, destination, agency, type, price, nights, status, subscription, views, image, facilities, description)
        VALUES (@title, @destination, @agency, @type, @price, @nights, @status, @subscription, @views, @image, @facilities, @description)
    `);

    const insertAll = db.transaction((packages) => {
        for (const pkg of packages) insert.run(pkg);
    });

    insertAll(DEMO_PACKAGES);
    console.log(`[DB] Seed complete — inserted ${DEMO_PACKAGES.length} demo packages.`);
}

module.exports = { runSeed };
