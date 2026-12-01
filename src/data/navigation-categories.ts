export interface NavSubcategoryItem {
  id: string;
  slug?: string;
  name: string;
  nameHi?: string;
  specBadge?: string;
  description?: string;
  imageUrl?: string;
  href: string;
}

export interface NavCategoryItem {
  id: string;
  slug: string;
  name: string;
  nameHi: string;
  shortName: string;
  tagline: string;
  badge?: string;
  badgeColor?: string;
  imageUrl?: string;
  iconName:
    | 'Hexagon'
    | 'Bolt'
    | 'Wrench'
    | 'ShieldCheck'
    | 'Layers'
    | 'Car'
    | 'Anchor'
    | 'Flame'
    | 'CircleDot'
    | 'Disc'
    | 'Home'
    | 'Lock';
  href: string;
  subcategories: NavSubcategoryItem[];
}

export const NAVIGATION_CATEGORIES: NavCategoryItem[] = [
  {
    id: 'cat-hex-bolts',
    slug: 'hex-bolts',
    name: 'Hex Bolts & Screws',
    nameHi: 'हेक्स बोल्ट व स्क्रू',
    shortName: 'Hex Bolts',
    tagline: 'High-tensile Grade 8.8, 10.9 & SS full & half thread bolts (DIN 931 / 933)',
    badge: 'DIN 931/933',
    badgeColor: '#0052CC',
    iconName: 'Hexagon',
    href: '/products?category=HEX%20BOLTS',
    subcategories: [
      {
        id: 'hex-bolts-din931',
        name: 'Hex Bolts (Half Thread - DIN 931)',
        nameHi: 'हाफ थ्रेड हेक्स बोल्ट',
        specBadge: 'DIN 931 / ISO 4014',
        description: 'Unthreaded shank for maximum shear resistance in steel structures',
        href: '/products?category=HEX%20BOLTS&standard=DIN%20931',
      },
      {
        id: 'hex-screws-din933',
        name: 'Hex Screws (Full Thread - DIN 933)',
        nameHi: 'फुल थ्रेड हेक्स स्क्रू',
        specBadge: 'DIN 933 / ISO 4017',
        description: 'Continuous thread to head for tapped machine holes and PEB',
        href: '/products?category=HEX%20SCREWS&standard=DIN%20933',
      },
      {
        id: 'hex-bolts-grade88',
        name: 'Grade 8.8 High-Tensile Bolts',
        nameHi: 'ग्रेड 8.8 हाई-टेन्साइल',
        specBadge: 'Grade 8.8 (800 MPa)',
        description: 'Quenched & tempered medium carbon steel for heavy infrastructure',
        href: '/products?category=HEX%20BOLTS&grade=8.8',
      },
      {
        id: 'hex-bolts-grade109',
        name: 'Grade 10.9 Heavy Structural Bolts',
        nameHi: 'ग्रेड 10.9 हेवी लोड',
        specBadge: 'Grade 10.9 (1000 MPa)',
        description: 'Alloy steel high-stress bolts for cranes, bridges and towers',
        href: '/products?category=HEX%20BOLTS&grade=10.9',
      },
      {
        id: 'hex-bolts-ss304',
        name: 'Stainless Steel SS 304 (A2-70)',
        nameHi: 'एसएस 304 स्टेनलेस स्टील',
        specBadge: 'SS 304 / A2-70',
        description: 'Austenitic stainless steel for food processing, chemical and solar',
        href: '/products?category=HEX%20BOLTS&grade=SS%20304%20(A2-70)',
      },
      {
        id: 'hex-bolts-hdg',
        name: 'Hot Dip Galvanized (HDG) Bolts',
        nameHi: 'हॉट डिप गैल्वनाइज्ड',
        specBadge: 'HDG Zinc Coated',
        description: 'Heavy 50-micron zinc coating for outdoor atmospheric exposure',
        href: '/products?category=HEX%20BOLTS&finish=Hot%20Dip%20Galvanized%20(HDG)',
      },
    ],
  },
  {
    id: 'cat-hex-screws',
    slug: 'hex-screws',
    name: 'Hexagon Head Screws',
    nameHi: 'हेक्सागन हेड स्क्रू',
    shortName: 'Hex Screws',
    tagline: 'Precision engineered metric full thread screws across 16,000+ sizes',
    badge: '16,000+ SIZES',
    badgeColor: '#0A192F',
    iconName: 'Bolt',
    href: '/products?category=HEX%20SCREWS',
    subcategories: [
      {
        id: 'hex-screws-metric',
        name: 'DIN 933 Metric Full Thread (M4 to M48)',
        nameHi: 'मीट्रिक फुल थ्रेड M4-M48',
        specBadge: 'DIN 933 / ISO 4017',
        description: 'Universal standard metric full thread hexagon head set screws',
        href: '/products?category=HEX%20SCREWS&standard=DIN%20933',
      },
      {
        id: 'hex-screws-gr88',
        name: 'Grade 8.8 Metric Hex Set Screws',
        nameHi: 'ग्रेड 8.8 हेक्स सेट स्क्रू',
        specBadge: 'Grade 8.8',
        description: 'High tensile fully threaded bolts for standard machine building',
        href: '/products?category=HEX%20SCREWS&grade=8.8',
      },
      {
        id: 'hex-screws-gr109',
        name: 'Grade 10.9 High Load Screws',
        nameHi: 'ग्रेड 10.9 हाई लोड स्क्रू',
        specBadge: 'Grade 10.9',
        description: 'Heat-treated alloy steel for extreme clamping pressures',
        href: '/products?category=HEX%20SCREWS&grade=10.9',
      },
      {
        id: 'hex-screws-zinc',
        name: 'Zinc Plated (ZP) Hex Screws',
        nameHi: 'जिंक प्लेटेड (सफेद)',
        specBadge: 'Zinc Plated (ZP)',
        description: 'Clean trivalent clear zinc passivated finish for rust prevention',
        href: '/products?category=HEX%20SCREWS&finish=Zinc%20Plated%20(ZP)',
      },
      {
        id: 'hex-screws-black',
        name: 'Black Passivated (BP) Hex Screws',
        nameHi: 'ब्लैक ऑक्साइड / पैसिवेशन',
        specBadge: 'Black Passivated (BP)',
        description: 'Black oxide oiled finish for industrial assemblies and machinery',
        href: '/products?category=HEX%20SCREWS&finish=Black%20Passivated%20(BP)',
      },
    ],
  },
  {
    id: 'cat-socket-head',
    slug: 'socket-head',
    name: 'Socket Allen Screws',
    nameHi: 'सॉकेट हेड कैप स्क्रू (एलन)',
    shortName: 'Socket / Allen',
    tagline: 'Grade 12.9 high-tensile Allen bolts (DIN 912) and precision Grub screws',
    badge: 'Grade 12.9',
    badgeColor: '#D97706',
    iconName: 'Wrench',
    href: '/products?category=SOCKET%20HEAD',
    subcategories: [
      {
        id: 'socket-din912',
        name: 'Socket Head Cap Screws (DIN 912)',
        nameHi: 'सॉकेट हेड कैप स्क्रू',
        specBadge: 'DIN 912 / ISO 4762',
        description: 'Cylindrical head with internal hex drive for confined clearance joints',
        href: '/products?category=SOCKET%20HEAD&standard=DIN%20912',
      },
      {
        id: 'socket-csk-din7991',
        name: 'Countersunk Socket Screws (CSK / DIN 7991)',
        nameHi: 'काउंटरसंक (CSK) एलन स्क्रू',
        specBadge: 'DIN 7991 / ISO 10642',
        description: 'Flush surface 90° taper head for smooth aerodynamic sliding faces',
        href: '/products?category=SOCKET%20HEAD&standard=DIN%207991',
      },
      {
        id: 'socket-button-iso7380',
        name: 'Button Head Socket Screws (ISO 7380)',
        nameHi: 'बटन हेड एलन स्क्रू',
        specBadge: 'ISO 7380 Dome',
        description: 'Low-profile rounded dome head for aesthetic sheet metal assembly',
        href: '/products?category=SOCKET%20HEAD&standard=ISO%207380',
      },
      {
        id: 'socket-grub-din916',
        name: 'Grub / Socket Set Screws (DIN 916)',
        nameHi: 'ग्रब स्क्रू (कप पॉइंट)',
        specBadge: 'DIN 916 Cup Point',
        description: 'Headless threaded screw with cup point for locking pulleys and gears',
        href: '/products?category=SOCKET%20HEAD&standard=DIN%20916',
      },
      {
        id: 'socket-gr129',
        name: 'Grade 12.9 Ultra High Tensile',
        nameHi: 'ग्रेड 12.9 अल्ट्रा हाई टेन्साइल',
        specBadge: 'Grade 12.9 (1220 MPa)',
        description: 'Highest strength grade available for press tools and automotive engines',
        href: '/products?category=SOCKET%20HEAD&grade=12.9',
      },
    ],
  },
  {
    id: 'cat-hsfg-bolts',
    slug: 'hsfg-bolts',
    name: 'HSFG Structural Bolts',
    nameHi: 'एचएसएफजी स्ट्रक्चरल बोल्ट',
    shortName: 'HSFG Structural',
    tagline: 'High Strength Friction Grip bolts for civil, bridges & railway infrastructure',
    badge: 'IS 3757',
    badgeColor: '#7C3AED',
    iconName: 'ShieldCheck',
    href: '/products?category=HSFG%20BOLTS',
    subcategories: [
      {
        id: 'hsfg-bolts-is3757',
        name: 'HSFG Structural Bolts (IS 3757 / ISO 7411)',
        nameHi: 'एचएसएफजी स्ट्रक्चरल बोल्ट',
        specBadge: 'IS 3757 / ISO 7411',
        description: 'Heavy head friction grip bolts designed for slip-critical joints',
        href: '/products?category=HSFG%20BOLTS&standard=IS%203757',
      },
      {
        id: 'hsfg-nuts-is6623',
        name: 'HSFG Heavy Hex Structural Nuts (IS 6623)',
        nameHi: 'एचएसएफजी हेवी हेक्स नट',
        specBadge: 'IS 6623 Heavy Hex',
        description: 'High-strength mating nuts calibrated for structural bolt pre-tensioning',
        href: '/products?category=HSFG%20BOLTS&standard=IS%206623',
      },
      {
        id: 'hsfg-washers-is6649',
        name: 'HSFG Hardened Structural Washers (IS 6649)',
        nameHi: 'एचएसएफजी हार्डन्ड वाशर',
        specBadge: 'IS 6649 Hardened',
        description: 'Through-hardened flat washers for uniform load distribution',
        href: '/products?category=WASHERS&standard=IS%206649',
      },
      {
        id: 'hsfg-grade109',
        name: 'Grade 8.8S / 10.9S Structural Assemblies',
        nameHi: 'ग्रेड 8.8S व 10.9S सेट्स',
        specBadge: 'Grade 8.8S & 10.9S',
        description: 'Complete bolt, nut, and washer assemblies with 3.1 mill certs',
        href: '/products?category=HSFG%20BOLTS&grade=10.9',
      },
    ],
  },
  {
    id: 'cat-hex-flange',
    slug: 'hex-flange-bolts',
    name: 'Hex Flange & Frame Bolts',
    nameHi: 'हेक्स फ्लैंज बोल्ट',
    shortName: 'Flange Bolts',
    tagline: 'Integrated washer face bolts (DIN 6921) for automotive and frame assemblies',
    badge: 'DIN 6921',
    badgeColor: '#059669',
    iconName: 'Layers',
    href: '/products?category=HEX%20FLANGE%20BOLTS',
    subcategories: [
      {
        id: 'flange-serrated-din6921',
        name: 'Serrated Hex Flange Bolts (DIN 6921)',
        nameHi: 'सेरेटेड फ्लैंज बोल्ट (एंटी-वाइब्रेशन)',
        specBadge: 'DIN 6921 Serrated',
        description: 'Under-head teeth lock into metal to resist extreme vibration loosening',
        href: '/products?category=HEX%20FLANGE%20BOLTS&standard=DIN%206921',
      },
      {
        id: 'flange-smooth',
        name: 'Non-Serrated Smooth Flange Frame Bolts',
        nameHi: 'स्मूथ फ्लैंज फ्रेम बोल्ट',
        specBadge: 'Smooth Washer Face',
        description: 'Distributes clamp pressure across thin-gauge sheet without scratching',
        href: '/products?category=HEX%20FLANGE%20BOLTS',
      },
      {
        id: 'flange-automotive-gr88',
        name: 'Automotive Grade 8.8 & 10.9 Flange Bolts',
        nameHi: 'ऑटोमोटिव ग्रेड 8.8 व 10.9',
        specBadge: 'Grade 8.8 / 10.9',
        description: 'Engine, chassis, and transmission mounting fasteners',
        href: '/products?category=HEX%20FLANGE%20BOLTS&grade=8.8',
      },
    ],
  },
  {
    id: 'cat-carriage-bolts',
    slug: 'carriage-bolts',
    name: 'Carriage & Coach Bolts',
    nameHi: 'कैरिज व कोच बोल्ट',
    shortName: 'Carriage Bolts',
    tagline: 'Mushroom head square neck carriage bolts (DIN 603) for timber & security',
    badge: 'DIN 603',
    badgeColor: '#0284C7',
    iconName: 'Car',
    href: '/products?category=CARRIAGE%20BOLTS',
    subcategories: [
      {
        id: 'carriage-din603',
        name: 'Round Head Square Neck Bolts (DIN 603)',
        nameHi: 'राउंड हेड स्क्वायर नेक (DIN 603)',
        specBadge: 'DIN 603 / ISO 8677',
        description: 'Square shoulder locks into wood or punched metal slots during tightening',
        href: '/products?category=CARRIAGE%20BOLTS&standard=DIN%20603',
      },
      {
        id: 'carriage-zinc',
        name: 'Zinc Plated Coach Bolts & Screws',
        nameHi: 'जिंक प्लेटेड कोच बोल्ट',
        specBadge: 'Zinc Passivated',
        description: 'Rust-resistant coating for trailer bodies, wooden pallets, and gates',
        href: '/products?category=CARRIAGE%20BOLTS&finish=Zinc%20Plated%20(ZP)',
      },
      {
        id: 'carriage-gr46',
        name: 'Mild Steel 4.6 & Grade 8.8 Coach Bolts',
        nameHi: 'ग्रेड 4.6 व 8.8 कोच बोल्ट',
        specBadge: 'Grade 4.6 / 8.8',
        description: 'High shear strength fasteners for timber frameworks and farm equipment',
        href: '/products?category=CARRIAGE%20BOLTS&grade=4.6',
      },
    ],
  },
  {
    id: 'cat-threaded-rods',
    slug: 'threaded-rods',
    name: 'Threaded Rods & Studs',
    nameHi: 'थ्रेडेड रॉड व स्टड बोल्ट',
    shortName: 'Threaded Rods',
    tagline: 'Continuous 1M, 2M, 3M rods and ASTM A193 B7 heavy stud bolts',
    badge: 'ASTM A193 B7',
    badgeColor: '#DC2626',
    iconName: 'Anchor',
    href: '/products?category=THREADED%20RODS',
    subcategories: [
      {
        id: 'rods-din975',
        name: 'Continuous All-Thread Rods 1M, 2M, 3M (DIN 975)',
        nameHi: '1M, 2M, 3M फुल थ्रेडेड रॉड',
        specBadge: 'DIN 975 / DIN 976',
        description: 'Full-length metric threaded rods for HVAC hangers, pipe supports & ceiling suspension',
        href: '/products?category=THREADED%20RODS&standard=DIN%20975',
      },
      {
        id: 'studs-astm-b7',
        name: 'ASTM A193 Grade B7 High-Tensile Studs',
        nameHi: 'एएसटीएम बी7 हाई टेन्साइल स्टड्स',
        specBadge: 'ASTM A193 B7',
        description: 'Heat-treated chromium-molybdenum steel for high-pressure oil & gas flanges',
        href: '/products?category=THREADED%20RODS&grade=ASTM%20A193%20B7',
      },
      {
        id: 'rods-ss304',
        name: 'Stainless Steel Threaded Rods (SS 304 / SS 316)',
        nameHi: 'एसएस 304 व एसएस 316 रॉड्स',
        specBadge: 'SS 304 & SS 316',
        description: 'Acid, chemical and saltwater corrosion proof full-thread studs',
        href: '/products?category=THREADED%20RODS&grade=SS%20304%20(A2-70)',
      },
      {
        id: 'rods-hdg',
        name: 'Hot Dip Galvanized Tie Rods & Studs',
        nameHi: 'हॉट डिप गैल्वनाइज्ड रॉड्स',
        specBadge: 'HDG Zinc Coated',
        description: 'Weatherproof heavy zinc coated tie rods for outdoor solar and bridge civil work',
        href: '/products?category=THREADED%20RODS&finish=Hot%20Dip%20Galvanized%20(HDG)',
      },
    ],
  },
  {
    id: 'cat-hex-nuts',
    slug: 'hex-nuts',
    name: 'Hex Nuts & Lock Nuts',
    nameHi: 'हेक्स नट व लॉक नट',
    shortName: 'Hex Nuts',
    tagline: 'Precision internal thread DIN 934 hex, flange, and nyloc lock nuts',
    badge: 'DIN 934',
    badgeColor: '#059669',
    iconName: 'CircleDot',
    href: '/products?category=NUTS',
    subcategories: [
      {
        id: 'nuts-din934',
        name: 'Standard Metric Hex Nuts (DIN 934 / ISO 4032)',
        nameHi: 'स्टैंडर्ड हेक्स नट (DIN 934)',
        specBadge: 'DIN 934 / ISO 4032',
        description: 'Precision tapped internal metric threads in Grade 8 and Grade 10',
        href: '/products?category=NUTS&standard=DIN%20934',
      },
      {
        id: 'nuts-nyloc-din985',
        name: 'Nyloc Self-Locking Insert Nuts (DIN 985)',
        nameHi: 'नायलॉक लॉक नट (DIN 985)',
        specBadge: 'DIN 985 Nyloc',
        description: 'Embedded nylon collar prevents nut back-off under high vibration',
        href: '/products?category=NUTS&standard=DIN%20985',
      },
      {
        id: 'nuts-flange-din6923',
        name: 'Hexagon Flange Lock Nuts (DIN 6923)',
        nameHi: 'हेक्स फ्लैंज लॉक नट',
        specBadge: 'DIN 6923 Flange',
        description: 'Integrated wide circular washer base prevents frame distortion',
        href: '/products?category=NUTS&standard=DIN%206923',
      },
      {
        id: 'nuts-astm-2h',
        name: 'ASTM A194 Grade 2H Heavy Hex Nuts',
        nameHi: 'एएसटीएम 2एच हेवी हेक्स नट',
        specBadge: 'ASTM A194 2H',
        description: 'Heavy pattern hex nuts specifically heat-treated to match B7 studs',
        href: '/products?category=NUTS&grade=ASTM%20A194%202H',
      },
      {
        id: 'nuts-dome-din1587',
        name: 'Dome Cap / Acorn Nuts (DIN 1587)',
        nameHi: 'डोम कैप / एकॉर्न नट (DIN 1587)',
        specBadge: 'DIN 1587 Cap Nut',
        description: 'Decorative closed rounded dome prevents snags and covers exposed threads',
        href: '/products?category=NUTS&standard=DIN%201587',
      },
    ],
  },
  {
    id: 'cat-washers',
    slug: 'washers',
    name: 'Industrial Washers',
    nameHi: 'प्लेन व स्प्रिंग वाशर',
    shortName: 'Washers',
    tagline: 'Flat plain washers, spring split & disc washers for vibration lock',
    badge: 'DIN 125/127',
    badgeColor: '#4F46E5',
    iconName: 'Disc',
    href: '/products?category=WASHERS',
    subcategories: [
      {
        id: 'washers-plain-din125',
        name: 'Metric Plain Flat Washers (DIN 125A / ISO 7089)',
        nameHi: 'प्लेन फ्लैट वाशर (DIN 125A)',
        specBadge: 'DIN 125A / ISO 7089',
        description: 'Standard flat washer distributes bolt clamping pressure evenly',
        href: '/products?category=WASHERS&standard=DIN%20125',
      },
      {
        id: 'washers-spring-din127',
        name: 'Spring Split Lock Washers (DIN 127B)',
        nameHi: 'स्प्रिंग स्प्लिट वाशर (DIN 127B)',
        specBadge: 'DIN 127B Spring',
        description: 'Helical split spring tension maintains pressure during thermal cycles',
        href: '/products?category=WASHERS&standard=DIN%20127',
      },
      {
        id: 'washers-penny-din9021',
        name: 'Large OD Penny Washers (DIN 9021)',
        nameHi: 'लार्ज आउटर डाया (पेनी वाशर)',
        specBadge: 'DIN 9021 (3x Dia)',
        description: 'Extra-wide outer diameter for soft timber and slotted holes',
        href: '/products?category=WASHERS&standard=DIN%209021',
      },
      {
        id: 'washers-hardened-is6649',
        name: 'Hardened Structural Washers (IS 6649)',
        nameHi: 'हार्डन्ड स्ट्रक्चरल वाशर',
        specBadge: 'IS 6649 / ASTM F436',
        description: 'Through-hardened steel washers matching high-strength HSFG bolts',
        href: '/products?category=WASHERS&standard=IS%206649',
      },
    ],
  },
  {
    id: 'cat-roofing-bolts',
    slug: 'roofing-bolts',
    name: 'Roofing & Cladding Bolts',
    nameHi: 'रूफिंग बोल्ट व स्क्रू',
    shortName: 'Roofing Bolts',
    tagline: 'Cross-slotted mushroom head bolts with square nuts for tin sheds & cladding',
    badge: 'Mushroom Head',
    badgeColor: '#475569',
    iconName: 'Home',
    href: '/products?category=ROOFING%20BOLTS',
    subcategories: [
      {
        id: 'roofing-mushroom',
        name: 'Cross-Slotted Mushroom Head Roofing Bolts',
        nameHi: 'मशरूम हेड रूफिंग बोल्ट',
        specBadge: 'Mushroom Head',
        description: 'Wide flat mushroom profile prevents sheet tear-out during storms',
        href: '/products?category=ROOFING%20BOLTS',
      },
      {
        id: 'roofing-sq-nut',
        name: 'Roofing Bolts with Pressed Square Nuts',
        nameHi: 'स्क्वायर नट रूफिंग सेट',
        specBadge: 'Square Nut Set',
        description: 'Complete assemblies with square nuts that grip channels without rotating',
        href: '/products?category=ROOFING%20BOLTS',
      },
      {
        id: 'roofing-sdst',
        name: 'Self-Drilling Hex Washer Screws (SDST)',
        nameHi: 'सेल्फ ड्रिलिंग स्क्रू (SDST)',
        specBadge: 'Hex Washer Self-Drill',
        description: 'Drills directly through metal roofing sheets and purlins in one step',
        href: '/products?category=ROOFING%20BOLTS',
      },
    ],
  },
  {
    id: 'cat-anti-theft',
    slug: 'anti-theft-bolts',
    name: 'Anti-Theft Security Bolts',
    nameHi: 'एंटी-थेफ्ट सिक्योरिटी बोल्ट',
    shortName: 'Anti-Theft',
    tagline: 'Tamper-proof shear bolts and one-way drive fasteners for public infrastructure',
    badge: 'Tamper-Proof',
    badgeColor: '#1E293B',
    iconName: 'Lock',
    href: '/products?category=ANTI%20THEFT%20BOLTS',
    subcategories: [
      {
        id: 'security-shear',
        name: 'Shear-Off Tamper-Proof Hex Bolts & Nuts',
        nameHi: 'शियर-ऑफ सिक्योरिटी बोल्ट',
        specBadge: 'Shear-Off Snap Head',
        description: 'Hex driving head snaps off at calibrated torque leaving a tamper-proof cone',
        href: '/products?category=ANTI%20THEFT%20BOLTS',
      },
      {
        id: 'security-oneway',
        name: 'One-Way Drive Security Screws (Solar Panels)',
        nameHi: 'वन-वे ड्राइव सोलर स्क्रू',
        specBadge: 'One-Way Drive',
        description: 'Engineered slotted head can only be tightened; cannot be loosened with screwdriver',
        href: '/products?category=ANTI%20THEFT%20BOLTS',
      },
      {
        id: 'security-pin',
        name: 'Pin-Torx & Pin-Hex Security Drive Fasteners',
        nameHi: 'पिन-टॉर्क व पिन-हेक्स स्क्रू',
        specBadge: 'Pin-Torx / Pin-Hex',
        description: 'Central security pin requires special matched security bits',
        href: '/products?category=ANTI%20THEFT%20BOLTS',
      },
    ],
  },
  {
    id: 'cat-surplus-deals',
    slug: 'surplus-deals',
    name: 'Surplus Fastener Depot',
    nameHi: 'सरप्लस स्टॉक (-60% छूट)',
    shortName: 'Surplus (-60%)',
    tagline: 'Certified overstock fasteners from completed infrastructure contracts',
    badge: '-60% SURPLUS',
    badgeColor: '#FF6B00',
    iconName: 'Flame',
    href: '/surplus',
    subcategories: [
      {
        id: 'surplus-hex-bolts',
        name: 'Surplus High Tensile Hex Bolts (-60% Off)',
        nameHi: 'सरप्लस हेक्स बोल्ट लॉट्स',
        specBadge: '60% Below Standard',
        description: 'Verified factory over-runs of Grade 8.8 and 10.9 hex bolts',
        href: '/products?surplus=true&category=HEX%20BOLTS',
      },
      {
        id: 'surplus-studs',
        name: 'Overstock Heavy Studs & Rods Clearance',
        nameHi: 'सरप्लस स्टड व रॉड लॉट्स',
        specBadge: 'Overstock B7 Studs',
        description: 'Contract surplus ASTM A193 B7 stud bolts at clearance rates',
        href: '/products?surplus=true&category=THREADED%20RODS',
      },
      {
        id: 'surplus-all',
        name: 'Browse All Surplus Clearance Lots (Pallets & Boxes)',
        nameHi: 'पूरा सरप्लस डिपो देखें',
        specBadge: 'Instant Dispatch',
        description: 'Direct factory warehouse stock ready for same-day logistics pickup',
        href: '/surplus',
      },
    ],
  },
];

/**
 * Automatically generates a clean URL-safe slug from any category or subcategory name.
 */
export function toCategorySlug(input: string): string {
  return (input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Automatically generates the dedicated category page path (/products/<slug>).
 */
export function getCategoryPageHref(
  categoryOrSlug: Pick<NavCategoryItem, 'slug' | 'name'> | string
): string {
  if (typeof categoryOrSlug === 'string') {
    const cleanSlug = toCategorySlug(categoryOrSlug);
    return `/products/${cleanSlug || 'all'}`;
  }
  const slug = categoryOrSlug.slug?.trim() || toCategorySlug(categoryOrSlug.name);
  return `/products/${slug || 'all'}`;
}

/**
 * Extracts the underlying MySQL/catalog category filter value from a href like `/products?category=HEX%20BOLTS`.
 */
export function extractCategoryQueryFromHref(href?: string): string {
  if (!href) return '';
  const match = href.match(/[?&]category=([^&]+)/i);
  return match ? decodeURIComponent(match[1]).trim() : '';
}

/**
 * Matches a URL slug (exact slug, normalized name, shortName, id, or DB category token) to a navigation category.
 */
export function findNavCategoryBySlug(slug: string): NavCategoryItem | undefined {
  const normalized = toCategorySlug(decodeURIComponent(slug || ''));
  if (!normalized) return undefined;

  return NAVIGATION_CATEGORIES.find((cat) => {
    if (toCategorySlug(cat.slug) === normalized) return true;
    if (toCategorySlug(cat.name) === normalized) return true;
    if (toCategorySlug(cat.shortName) === normalized) return true;
    if (toCategorySlug(cat.id.replace(/^cat-/, '')) === normalized) return true;
    const queryCat = extractCategoryQueryFromHref(cat.href);
    if (queryCat && toCategorySlug(queryCat) === normalized) return true;
    return false;
  });
}

/**
 * Guarantees a valid local fastener asset path for any category or subcategory card.
 */
export function getCategoryImageFallback(slugOrName: string = ''): string {
  const s = slugOrName.toLowerCase();
  if (s.includes('grub')) return '/assets/images/grub-screw-real.png';
  if (s.includes('socket') || s.includes('allen')) return '/assets/images/grub-screw-real.png';
  if (s.includes('hsfg') || s.includes('structural')) return '/assets/quality_cert_inspection.jpg';
  if (s.includes('anchor') || s.includes('foundation')) return '/assets/anchor_bolt.jpg';
  if (s.includes('rod') || s.includes('stud')) return '/assets/global_infra_bridge.jpg';
  if (s.includes('washer') || s.includes('surplus')) return '/assets/quality_optical_sorting.jpg';
  if (s.includes('anti-theft') || s.includes('security') || s.includes('solar')) return '/assets/global_solar_wind.jpg';
  if (s.includes('roofing') || s.includes('carriage')) return '/assets/hero.jpg';
  if (s.includes('din 933') || s.includes('hex-screw') || s.includes('nut')) return '/assets/bolt_din933_zinc_1792746574604.jpg';
  return '/assets/bolt_zinc.jpg';
}
