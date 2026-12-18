import { attractions } from './atlas'
import type { Destination } from '../types'

// Owned by Developer 3 (maps and catalogue). Target: 30–50 destinations across many states.
//
// Rules:
// - ids are stable kebab-case; never rename one after launch.
// - Copy coordinates from the destination's Wikidata item (property P625, CC0) and put its
//   Q-id in wikidataId. Verified 17 Dec 2026.
// - Write blurbs ourselves; do not copy text from Wikipedia or travel sites.
// - Rarity reflects effort to get there: COMMON city landmark ... LEGENDARY remote and hard.
export const DESTINATIONS: readonly Destination[] = [
  ...attractions,
  {
    id: 'taj-mahal', name: 'Taj Mahal', stateCode: 'UP', locality: 'Agra',
    lat: 27.175, lng: 78.04194444444444, radiusM: 400, category: 'HERITAGE', rarity: 'UNCOMMON',
    blurb: 'The white marble mausoleum on the Yamuna, best seen at sunrise.',
    wikidataId: 'Q9141', unesco: true,
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Taj_Mahal_%28Edited%29.jpeg/960px-Taj_Mahal_%28Edited%29.jpeg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Taj_Mahal_(Edited).jpeg",
      credit: "© Yann Forget / Wikimedia Commons", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'india-gate', name: 'India Gate', stateCode: 'DL', locality: 'New Delhi',
    lat: 28.612863888889, lng: 77.229305555556, radiusM: 300, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'The war memorial arch at the end of Kartavya Path.',
    wikidataId: 'Q245347',
  },
  {
    id: 'qutub-minar', name: 'Qutub Minar', stateCode: 'DL', locality: 'Mehrauli',
    lat: 28.524355, lng: 77.185248, radiusM: 250, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'A soaring brick minaret surrounded by the ruins of early Delhi.',
    wikidataId: 'Q187635', unesco: true,
  },
  {
    id: 'gateway-of-india', name: 'Gateway of India', stateCode: 'MH', locality: 'Mumbai',
    lat: 18.921836, lng: 72.834705, radiusM: 250, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'The basalt arch facing the Arabian Sea at Apollo Bunder.',
    wikidataId: 'Q864862',
  },
  {
    id: 'hawa-mahal', name: 'Hawa Mahal', stateCode: 'RJ', locality: 'Jaipur',
    lat: 26.924, lng: 75.82672, radiusM: 200, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'The pink sandstone Palace of Winds with 953 small windows.',
    wikidataId: 'Q836531',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg/960px-East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:East_facade_Hawa_Mahal_Jaipur_from_ground_level_(July_2022)_-_img_01.jpg",
      credit: "Chainwit.", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'golden-temple', name: 'Golden Temple', stateCode: 'PB', locality: 'Amritsar',
    lat: 31.62, lng: 74.876667, radiusM: 300, category: 'SPIRITUAL', rarity: 'UNCOMMON',
    blurb: 'Harmandir Sahib, gleaming in the middle of its sacred pool.',
    wikidataId: 'Q180422',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Hamandir_Sahib_%28Golden_Temple%29.jpg/960px-Hamandir_Sahib_%28Golden_Temple%29.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Hamandir_Sahib_(Golden_Temple).jpg",
      credit: "Oleg Yunakov", license: "CC BY-SA 3.0",
    },
  },
  {
    id: 'charminar', name: 'Charminar', stateCode: 'TS', locality: 'Hyderabad',
    lat: 17.36160692, lng: 78.47465723, radiusM: 200, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'Four minarets at the heart of old Hyderabad\'s bazaars.',
    wikidataId: 'Q1771696',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d1/Charminar-Pride_of_Hyderabad.jpg/960px-Charminar-Pride_of_Hyderabad.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Charminar-Pride_of_Hyderabad.jpg",
      credit: "Gopikrishna Narla", license: "CC BY-SA 3.0",
    },
  },
  {
    id: 'victoria-memorial', name: 'Victoria Memorial', stateCode: 'WB', locality: 'Kolkata',
    lat: 22.5449, lng: 88.3425, radiusM: 300, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'A marble museum and gardens on the edge of the Maidan.',
    wikidataId: 'Q1356352',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/72/Victoria_Memorial_situated_in_Kolkata.jpg/960px-Victoria_Memorial_situated_in_Kolkata.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Victoria_Memorial_situated_in_Kolkata.jpg",
      credit: "Subhrajyoti07", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'mysore-palace', name: 'Mysore Palace', stateCode: 'KA', locality: 'Mysuru',
    lat: 12.303888888889, lng: 76.654444444444, radiusM: 300, category: 'HERITAGE', rarity: 'UNCOMMON',
    blurb: 'The Wadiyar palace, lit by thousands of bulbs on Sunday evenings.',
    wikidataId: 'Q456575',
  },
  {
    id: 'hampi', name: 'Hampi', stateCode: 'KA', locality: 'Vijayanagara',
    lat: 15.334547, lng: 76.462162, radiusM: 1500, category: 'HERITAGE', rarity: 'RARE',
    blurb: 'Boulder-strewn ruins of the Vijayanagara capital around the Virupaksha Temple.',
    wikidataId: 'Q26732', unesco: true,
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Hampi%2C_India%2C_Granite_boulders_of_Matanga_Hill.jpg/960px-Hampi%2C_India%2C_Granite_boulders_of_Matanga_Hill.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Hampi,_India,_Granite_boulders_of_Matanga_Hill.jpg",
      credit: "© Vyacheslav Argenberg", license: "CC BY 4.0",
    },
  },
  {
    id: 'bengaluru-palace', name: 'Bengaluru Palace', stateCode: 'KA', locality: 'Bengaluru',
    lat: 12.998529, lng: 77.592103, radiusM: 400, category: 'CITY', rarity: 'COMMON',
    blurb: 'Look for ivy climbing the turrets behind the palace lawns.',
    wikidataId: 'Q3520057',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/BLR_palace_main_entrance.jpg/960px-BLR_palace_main_entrance.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:BLR_palace_main_entrance.jpg",
      credit: "Argographx", license: "Public domain",
    },
  },
  {
    id: 'jog-falls', name: 'Jog Falls', stateCode: 'KA', locality: 'Shivamogga',
    lat: 14.23, lng: 74.81277777777778, radiusM: 1200, category: 'MOUNTAIN', rarity: 'RARE', adventure: ['TREK'],
    blurb: 'The Sharavathi drops over a long cliff in separate ribbons of water.',
    wikidataId: 'Q672241',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/Jog_Falls_at_Shimoga.jpg/960px-Jog_Falls_at_Shimoga.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Jog_Falls_at_Shimoga.jpg",
      credit: "Arkadeep Meta", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'marina-beach', name: 'Marina Beach', stateCode: 'TN', locality: 'Chennai',
    lat: 13.05418, lng: 80.28368, radiusM: 1800, category: 'COAST', rarity: 'COMMON',
    blurb: 'Follow the wide sweep of sand along the Bay of Bengal at sunrise.',
    wikidataId: 'Q673659',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/Kamarajar_Salai_and_Marina_Beach.jpg/960px-Kamarajar_Salai_and_Marina_Beach.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Kamarajar_Salai_and_Marina_Beach.jpg",
      credit: "PlaneMad/Wikimedia", license: "CC BY-SA 2.5",
    },
  },
  {
    id: 'shore-temple', name: 'Shore Temple', stateCode: 'TN', locality: 'Mamallapuram',
    lat: 12.61638889, lng: 80.19861111, radiusM: 300, category: 'HERITAGE', rarity: 'UNCOMMON',
    blurb: 'Sea air softens the carved granite bulls facing the twin towers.',
    wikidataId: 'Q1144279', unesco: true,
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/Mamallapuram.jpg/960px-Mamallapuram.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Mamallapuram.jpg",
      credit: "mckaysavage", license: "CC BY 2.0",
    },
  },
  {
    id: 'brihadisvara-temple', name: 'Brihadisvara Temple', stateCode: 'TN', locality: 'Thanjavur',
    lat: 10.78305556, lng: 79.1325, radiusM: 450, category: 'SPIRITUAL', rarity: 'UNCOMMON',
    blurb: 'Cross the courtyard for a full view of the great Chola tower.',
    wikidataId: 'Q916943', unesco: true,
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/Le_temple_de_Brihadishwara_%28Tanjore%2C_Inde%29_%2814354574611%29.jpg/960px-Le_temple_de_Brihadishwara_%28Tanjore%2C_Inde%29_%2814354574611%29.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Le_temple_de_Brihadishwara_(Tanjore,_Inde)_(14354574611).jpg",
      credit: "Jean-Pierre Dalbéra from Paris, France", license: "CC BY 2.0",
    },
  },
  {
    id: 'kovalam', name: 'Kovalam', stateCode: 'KL', locality: 'Thiruvananthapuram',
    lat: 8.3988, lng: 76.982, radiusM: 2500, category: 'COAST', rarity: 'UNCOMMON',
    blurb: 'Rocky headlands break this stretch of coast into small crescent beaches.',
    wikidataId: 'Q1785641',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/01KovalamBeach%26Kerala.jpg/960px-01KovalamBeach%26Kerala.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:01KovalamBeach%26Kerala.jpg",
      credit: "mehul.antani", license: "CC BY 2.0",
    },
  },
  {
    id: 'mattancherry-palace', name: 'Mattancherry Palace', stateCode: 'KL', locality: 'Kochi',
    lat: 9.958269857, lng: 76.259359, radiusM: 250, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'A simple tiled roof shelters rooms filled with painted stories.',
    wikidataId: 'Q1267941',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Mattancherry_Palace_DSC_0899.JPG/960px-Mattancherry_Palace_DSC_0899.JPG",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Mattancherry_Palace_DSC_0899.JPG",
      credit: "Ranjith Siji", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'calangute', name: 'Calangute', stateCode: 'GA', locality: 'North Goa',
    lat: 15.545, lng: 73.763055555556, radiusM: 2400, category: 'COAST', rarity: 'COMMON',
    blurb: 'Walk west from the village to the lively sands of North Goa.',
    wikidataId: 'Q861976',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Calangute-Busy-Beach.jpg/960px-Calangute-Busy-Beach.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Calangute-Busy-Beach.jpg",
      credit: "Uspn", license: "CC BY-SA 3.0",
    },
  },
  {
    id: 'konark-sun-temple', name: 'Konark Sun Temple', stateCode: 'OD', locality: 'Konark',
    lat: 19.887444, lng: 86.094596, radiusM: 350, category: 'HERITAGE', rarity: 'RARE',
    blurb: 'Look closely at the carved spokes of the stone chariot wheels.',
    wikidataId: 'Q752091', unesco: true,
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Konark_Sun_Temple_Architecture9.jpg/960px-Konark_Sun_Temple_Architecture9.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Konark_Sun_Temple_Architecture9.jpg",
      credit: "Dhruv Raj Kashyap", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'jagannath-temple', name: 'Jagannath Temple', stateCode: 'OD', locality: 'Puri',
    lat: 19.804722222222, lng: 85.818333333333, radiusM: 450, category: 'SPIRITUAL', rarity: 'UNCOMMON',
    blurb: 'The temple tower rises above the processional avenue of Puri.',
    wikidataId: 'Q1678260',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Shri_Jagannath_temple.jpg/960px-Shri_Jagannath_temple.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Shri_Jagannath_temple.jpg",
      credit: "Prachites", license: "CC BY-SA 3.0",
    },
  },
  {
    id: 'kamakhya-temple', name: 'Kamakhya Temple', stateCode: 'AS', locality: 'Guwahati',
    lat: 26.166426, lng: 91.705509, radiusM: 450, category: 'SPIRITUAL', rarity: 'UNCOMMON',
    blurb: 'Climb Nilachal Hill to the temple above the Brahmaputra.',
    wikidataId: 'Q3629418',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/The_Kamakhya_Temple%2C_2025.jpg/960px-The_Kamakhya_Temple%2C_2025.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:The_Kamakhya_Temple,_2025.jpg",
      credit: "JyotiPN", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'kaziranga-national-park', name: 'Kaziranga National Park', stateCode: 'AS', locality: 'Kaziranga',
    lat: 26.666666666667, lng: 93.35, radiusM: 3000, category: 'WILDLIFE', rarity: 'EPIC',
    blurb: 'Tall grass and shallow wetlands shelter the one-horned rhinoceros.',
    wikidataId: 'Q192764', unesco: true,
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/Indian_Rhinoceros_Rhinoceros_unicornis_by_Dr._Raju_Kasambe_%285%29.JPG/960px-Indian_Rhinoceros_Rhinoceros_unicornis_by_Dr._Raju_Kasambe_%285%29.JPG",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Indian_Rhinoceros_Rhinoceros_unicornis_by_Dr._Raju_Kasambe_(5).JPG",
      credit: "Dr. Raju Kasambe", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'tawang-monastery', name: 'Tawang Monastery', stateCode: 'AR', locality: 'Tawang',
    lat: 27.586388888888887, lng: 91.8575, radiusM: 500, category: 'SPIRITUAL', rarity: 'EPIC', adventure: ['SNOW', 'WINTER_SPECIAL'],
    blurb: 'White walls and golden roofs overlook the high valley of Tawang.',
    wikidataId: 'Q3349882',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Tawang_Monastery_%28Tibetan_Buddhist%29.jpg/960px-Tawang_Monastery_%28Tibetan_Buddhist%29.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Tawang_Monastery_(Tibetan_Buddhist).jpg",
      credit: "Vikramjit Kakati", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'nathu-la', name: 'Nathu La', stateCode: 'SK', locality: 'East Sikkim',
    lat: 27.386805555555554, lng: 88.83094444444444, radiusM: 1000, category: 'MOUNTAIN', rarity: 'LEGENDARY', adventure: ['SNOW', 'WINTER_SPECIAL'],
    blurb: 'A high pass on the old trade route through Sikkim. Access requires permission.',
    wikidataId: 'Q499714',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/6/65/Nathu_La%2C_a_mountain_pass_in_the_Himalayas_on_the_Indo-China_Border.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Nathu_La,_a_mountain_pass_in_the_Himalayas_on_the_Indo-China_Border.jpg",
      credit: "$udeep Bajpai", license: "CC BY 2.0",
    },
  },
  {
    id: 'rohtang-pass', name: 'Rohtang Pass', stateCode: 'HP', locality: 'Manali',
    lat: 32.371388888889, lng: 77.246388888889, radiusM: 1300, category: 'MOUNTAIN', rarity: 'EPIC', adventure: ['SNOW', 'SEASONAL'],
    blurb: 'The road climbs from the Kullu valley to the windswept divide with Lahaul.',
    wikidataId: 'Q633415',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/Chandra_Tributary_Rohtang_Lahaul_Jul19_D72_10383.jpg/960px-Chandra_Tributary_Rohtang_Lahaul_Jul19_D72_10383.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Chandra_Tributary_Rohtang_Lahaul_Jul19_D72_10383.jpg",
      credit: "Timothy Gonsalves", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'shanti-stupa', name: 'Shanti Stupa', stateCode: 'LA', locality: 'Leh',
    lat: 34.17361111, lng: 77.57472222, radiusM: 350, category: 'MOUNTAIN', rarity: 'RARE', adventure: ['TREK'],
    blurb: 'A white dome crowns the ridge above the old town of Leh.',
    wikidataId: 'Q2090440',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Shanti_Stupa.jpg/960px-Shanti_Stupa.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Shanti_Stupa.jpg",
      credit: "Michael Goodine", license: "CC BY 2.0",
    },
  },
  {
    id: 'kedarnath-temple', name: 'Kedarnath Temple', stateCode: 'UK', locality: 'Rudraprayag',
    lat: 30.733335, lng: 79.066659, radiusM: 400, category: 'SPIRITUAL', rarity: 'LEGENDARY', adventure: ['TREK', 'SEASONAL'],
    blurb: 'A long mountain pilgrimage ends at a stone shrine below the snow line.',
    wikidataId: 'Q866014',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Kedarnath_Temple_in_Rainy_season.jpg/960px-Kedarnath_Temple_in_Rainy_season.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Kedarnath_Temple_in_Rainy_season.jpg",
      credit: "Shivam Kumar 766", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'mahabodhi-temple', name: 'Mahabodhi Temple', stateCode: 'BR', locality: 'Bodh Gaya',
    lat: 24.696004, lng: 84.991358, radiusM: 350, category: 'SPIRITUAL', rarity: 'RARE',
    blurb: 'A tapering brick tower stands beside the sacred Bodhi tree.',
    wikidataId: 'Q4513', unesco: true,
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Mahabodhitemple.jpg/960px-Mahabodhitemple.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Mahabodhitemple.jpg",
      credit: "Bpilgrim", license: "CC BY-SA 2.5",
    },
  },
  {
    id: 'sanchi-stupa', name: 'Sanchi Stupa', stateCode: 'MP', locality: 'Sanchi',
    lat: 23.47944444, lng: 77.73972222, radiusM: 400, category: 'HERITAGE', rarity: 'RARE',
    blurb: 'Walk around the dome to see a different carved gateway on each side.',
    wikidataId: 'Q181123', unesco: true,
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/Stupa_1%2C_Sanchi_02.jpg/960px-Stupa_1%2C_Sanchi_02.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Stupa_1,_Sanchi_02.jpg",
      credit: "Bernard Gagnon", license: "CC BY-SA 3.0",
    },
  },
  {
    id: 'rani-ki-vav', name: 'Rani ki Vav', stateCode: 'GJ', locality: 'Patan',
    lat: 23.85892, lng: 72.10162, radiusM: 300, category: 'HERITAGE', rarity: 'RARE',
    blurb: 'Rows of carved figures follow the stairs down into this stepwell.',
    wikidataId: 'Q7293002', unesco: true,
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Rani_ki_vav_02.jpg/960px-Rani_ki_vav_02.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Rani_ki_vav_02.jpg",
      credit: "Bernard Gagnon", license: "CC BY-SA 3.0",
    },
  },
  {
    id: 'sabarmati-ashram', name: 'Sabarmati Ashram', stateCode: 'GJ', locality: 'Ahmedabad',
    lat: 23.06, lng: 72.580833, radiusM: 400, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'Shaded courtyards open towards the river at the ashram.',
    wikidataId: 'Q1410702',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/GANDHI_ASHRAM_03.jpg/960px-GANDHI_ASHRAM_03.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:GANDHI_ASHRAM_03.jpg",
      credit: "Umar", license: "CC BY-SA 3.0",
    },
  },
  {
    id: 'rock-garden', name: 'Rock Garden', stateCode: 'CH', locality: 'Chandigarh',
    lat: 30.752, lng: 76.807, radiusM: 450, category: 'CITY', rarity: 'COMMON',
    blurb: 'Broken tiles and discarded ceramics become figures along winding paths.',
    wikidataId: 'Q3041915',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Chandigarh_Rock_Garden_4.jpg/960px-Chandigarh_Rock_Garden_4.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Chandigarh_Rock_Garden_4.jpg",
      credit: "Ijon", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'red-fort', name: 'Red Fort', stateCode: 'DL', locality: 'Old Delhi',
    lat: 28.655833333333334, lng: 77.24027777777778, radiusM: 700, category: 'HERITAGE', rarity: 'COMMON',
    blurb: 'Enter through the red sandstone walls to explore Mughal pavilions.',
    wikidataId: 'Q45957', unesco: true,
  },
  {
    id: 'agra-fort', name: 'Agra Fort', stateCode: 'UP', locality: 'Agra',
    lat: 27.179583333333, lng: 78.021297222222, radiusM: 550, category: 'HERITAGE', rarity: 'UNCOMMON',
    blurb: 'Palace terraces look across the river bend towards the Taj Mahal.',
    wikidataId: 'Q171857', unesco: true,
  },
  {
    id: 'marine-drive', name: 'Marine Drive', stateCode: 'MH', locality: 'Mumbai',
    lat: 18.944, lng: 72.823, radiusM: 1600, category: 'COAST', rarity: 'COMMON',
    blurb: 'Follow the curve of Back Bay as the promenade lights come on.',
    wikidataId: 'Q985828',
  },
  {
    id: 'city-palace', name: 'City Palace', stateCode: 'RJ', locality: 'Jaipur',
    lat: 26.9255, lng: 75.8236, radiusM: 350, category: 'CITY', rarity: 'COMMON',
    blurb: 'Painted gateways lead from one royal courtyard to the next.',
    wikidataId: 'Q2723395',
  },
  {
    id: 'golconda-fort', name: 'Golconda Fort', stateCode: 'TS', locality: 'Hyderabad',
    lat: 17.38333611111111, lng: 78.40416944444445, radiusM: 850, category: 'HERITAGE', rarity: 'UNCOMMON',
    blurb: 'Climb through successive ramparts for a view over Hyderabad.',
    wikidataId: 'Q4141623',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Golkonda_Fort_12.jpg/960px-Golkonda_Fort_12.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Golkonda_Fort_12.jpg",
      credit: "Khadeeja Henna", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'ramakrishna-beach', name: 'Ramakrishna Beach', stateCode: 'AP', locality: 'Visakhapatnam',
    lat: 17.7117, lng: 83.3205, radiusM: 1100, category: 'COAST', rarity: 'COMMON',
    blurb: 'The waterfront promenade runs past an unusual museum inside a submarine.',
    wikidataId: 'Q7288804',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/RK_Beach_Visakhapatnam_Nov_2012_-_02.JPG/960px-RK_Beach_Visakhapatnam_Nov_2012_-_02.JPG",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:RK_Beach_Visakhapatnam_Nov_2012_-_02.JPG",
      credit: "Rishabh Tatiraju", license: "CC BY-SA 3.0",
    },
  },
  {
    id: 'ajanta-caves', name: 'Ajanta Caves', stateCode: 'MH', locality: 'Chhatrapati Sambhajinagar',
    lat: 20.55341667, lng: 75.70047222, radiusM: 700, category: 'HERITAGE', rarity: 'RARE',
    blurb: 'Rock-cut halls trace a horseshoe bend above the Waghora river.',
    wikidataId: 'Q184427', unesco: true,
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Ajanta_cave_no._9_2010.jpg/960px-Ajanta_cave_no._9_2010.jpg",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Ajanta_cave_no._9_2010.jpg",
      credit: "Marcin Białek", license: "CC BY-SA 4.0",
    },
  },
  {
    id: 'cellular-jail', name: 'Cellular Jail', stateCode: 'AN', locality: 'Sri Vijaya Puram',
    lat: 11.675, lng: 92.748, radiusM: 300, category: 'HERITAGE', rarity: 'EPIC',
    blurb: 'Narrow cells and long galleries tell the story of imprisoned freedom fighters.',
    wikidataId: 'Q3345501',
    image: {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/Front_View_of_Cellular_Jail%2C_Port_Blair.JPG/960px-Front_View_of_Cellular_Jail%2C_Port_Blair.JPG",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Front_View_of_Cellular_Jail,_Port_Blair.JPG",
      credit: "Jomesh", license: "CC BY 3.0",
    },
  },
]

export const DESTINATION_BY_ID: ReadonlyMap<string, Destination> = new Map(DESTINATIONS.map((d) => [d.id, d]))
