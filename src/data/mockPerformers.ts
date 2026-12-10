import type { CalendarBlock, CalendarBlockStatus } from '../types/database'
import type { PerformerReviewItem, PerformerView } from '../lib/performers'
import { addDays, toISODate } from '../lib/dates'

export const DEMO_PREFIX = 'demo-'

const DEMO_TODAY = new Date()

export const MOCK_PERFORMERS: PerformerView[] = [
  {
    id: 'demo-kafana-bend',
    fullName: 'Bend „Zlatna Šljiva“',
    city: 'Beograd',
    avatarUrl: null,
    phoneWhatsapp: null,
    bio: 'Šestoro ljudi, harmonika, truba i prava kafanska atmosfera. Svirka za svadbe, slave i kafane do zore — od Šabana i Zdravka do Dine Merlina. Dolazimo sa kompletnim ozvučenjem i rasvjetom.',
    repertoire:
      'Toma Zdravković, Šaban Šaulić, Haris Džinović, Halid Bešlić, Zdravko Čolić, Dino Merlin, Lepa Brena, Aca Lukas, starogradske pjesme i svadbena kola.',
    genres: ['Narodna/Kafana', 'Ex-Yu'],
    lineupType: 'band',
    travelRadius: 'region',
    hasOwnSound: true,
    startingPrice: 450,
    coverVideoUrl: null,
    coverImageUrl:
      'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=800&q=70',
    galleryUrls: [
      'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=75',
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=75',
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1000&q=75',
    ],
    instagram: 'zlatna.sljiva.bend',
    technicalRider: ['power_220v', 'stage_space', 'parking', 'sound_engineer'],
    publicGigs: [
      {
        id: 'demo-gig-1',
        date: toISODate(addDays(DEMO_TODAY, 4)),
        venue_name: 'Kafana Tri Šešira',
        city: 'Beograd',
      },
      {
        id: 'demo-gig-2',
        date: toISODate(addDays(DEMO_TODAY, 11)),
        venue_name: 'Splav Kej',
        city: 'Beograd',
      },
    ],
    packages: [
      {
        id: 'pkg-zs-1',
        name: 'Klupska / Kafanska svirka',
        duration: '2-3 sata',
        price: 450,
        description: 'Kompletan 6-člani bend, sopstveno ozvučenje i bina rasvjeta.',
      },
      {
        id: 'pkg-zs-2',
        name: 'Privatna proslava',
        duration: '4-5 sati',
        price: 750,
        description: 'Repertoar po dogovoru, tonac uključen i kratke pauze.',
      },
      {
        id: 'pkg-zs-3',
        name: 'Svadba — Cijelo veče',
        duration: 'Cijelo veče',
        price: 1350,
        description: 'Doček gostiju, prvi ples, narodna i zabavna blok-svirka do jutra.',
      },
    ],
    averageRating: 4.9,
    reviewCount: 2,
    isClaimed: true,
    createdBy: null,
    isDemo: true,
  },
  {
    id: 'demo-akusticni-duo',
    fullName: 'Ana & Luka Akustik',
    city: 'Trebinje',
    avatarUrl: null,
    phoneWhatsapp: null,
    bio: 'Akustični duo — gitara i vokal. Pop/rock hitovi 80-ih do danas u toplom, nenametljivom aranžmanu, savršeno za večere, terase i vinske podrume.',
    repertoire:
      'Oliver Dragojević, Gibonni, Nina Badrić, Sergej Ćetković, Dino Merlin, Ed Sheeran, Sting, Adele, Coldplay i akustični Ex-Yu pop/rock hitovi.',
    genres: ['Akustika', 'Pop/Rock'],
    lineupType: 'duo',
    travelRadius: 'fuel_agreement',
    hasOwnSound: true,
    startingPrice: 180,
    coverVideoUrl: null,
    coverImageUrl:
      'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=800&q=70',
    galleryUrls: [
      'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1000&q=75',
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=75',
      'https://images.unsplash.com/photo-1485579149621-3123dd979885?auto=format&fit=crop&w=1000&q=75',
    ],
    instagram: 'ana.i.luka.akustik',
    technicalRider: ['power_220v', 'parking', 'covered_stage'],
    publicGigs: [
      {
        id: 'demo-gig-3',
        date: toISODate(addDays(DEMO_TODAY, 5)),
        venue_name: 'City Pub',
        city: 'Trebinje',
      },
      {
        id: 'demo-gig-4',
        date: toISODate(addDays(DEMO_TODAY, 12)),
        venue_name: 'Vinarija Tvrdoš',
        city: 'Trebinje',
      },
    ],
    packages: [
      {
        id: 'pkg-al-1',
        name: 'Večernji akustični set',
        duration: '2-3 sata',
        price: 180,
        description: 'Idealno za restorane, vinske večeri i ljetne bašte (sopstveno ozvučenje).',
      },
      {
        id: 'pkg-al-2',
        name: 'Privatna proslava / Rođendan',
        duration: '4-5 sati',
        price: 300,
        description: 'Dva seta po želji domaćina + muzika sa zvučnika u pauzama.',
      },
    ],
    averageRating: 5.0,
    reviewCount: 2,
    isClaimed: true,
    createdBy: null,
    isDemo: true,
  },
  {
    id: 'demo-dj-vuk',
    fullName: 'DJ Nemanja Vuk',
    city: 'Novi Sad',
    avatarUrl: null,
    phoneWhatsapp: null,
    bio: 'Resident DJ novosadskih klubova. House, deep i commercial miks sa balkanskim edit-ima koji dižu podijum. Sopstveni kontroler, zvučnici i light show.',
    repertoire:
      'Deep & Afro House, Tech House, 2000s/2010s commercial pop remix-i, Calvin Harris, David Guetta, Fred again.., kao i klupski Ex-Yu i Balkan edit-i.',
    genres: ['DJ / House', 'Pop/Rock'],
    lineupType: 'dj',
    travelRadius: 'region',
    hasOwnSound: true,
    startingPrice: 250,
    coverVideoUrl: null,
    coverImageUrl:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=800&q=70',
    galleryUrls: [
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1000&q=75',
      'https://images.unsplash.com/photo-1571266028243-e4733b0f0bb0?auto=format&fit=crop&w=1000&q=75',
      'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1000&q=75',
    ],
    instagram: 'dj.nemanja.vuk',
    technicalRider: ['power_220v', 'parking', 'covered_stage'],
    publicGigs: [
      {
        id: 'demo-gig-5',
        date: toISODate(addDays(DEMO_TODAY, 3)),
        venue_name: 'Klub Fabrika',
        city: 'Novi Sad',
      },
      {
        id: 'demo-gig-6',
        date: toISODate(addDays(DEMO_TODAY, 10)),
        venue_name: 'Kej Beach Bar',
        city: 'Novi Sad',
      },
    ],
    packages: [
      {
        id: 'pkg-dj-1',
        name: 'Klub / Bar DJ Set',
        duration: '2-3 sata',
        price: 250,
        description: 'Pioneer DJ set, prilagođen publici i dinamici lokala.',
      },
      {
        id: 'pkg-dj-2',
        name: 'Privatna žurka + Light Show',
        duration: '4-5 sati',
        price: 420,
        description: 'Sopstveni razglas do 150 osoba, bežični mikrofon i ambijentalna rasvjeta.',
      },
    ],
    averageRating: 4.8,
    reviewCount: 2,
    isClaimed: true,
    createdBy: null,
    isDemo: true,
  },
  {
    id: 'demo-mladen-solo',
    fullName: 'Mladen Solo Live',
    city: 'Budva',
    avatarUrl: null,
    phoneWhatsapp: null,
    bio: 'Jedan čovjek, gitara i loop stanica. Ex-Yu klasici i pop/rock evergreen-i, od Bajage do Parnog Valjka. Idealan za plažne barove i ljetne bašte uz Jadran.',
    repertoire:
      'Bajaga, Parni Valjak, Bijelo Dugme, Prljavo Kazalište, EKV, Crvena Jabuka, Zdravko Čolić, Massimo, uz strane rock klasike (Pink Floyd, Dire Straits, Oasis).',
    genres: ['Ex-Yu', 'Akustika', 'Pop/Rock'],
    lineupType: 'solo',
    travelRadius: 'fuel_agreement',
    hasOwnSound: false,
    startingPrice: 120,
    coverVideoUrl: null,
    coverImageUrl:
      'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=800&q=70',
    galleryUrls: [
      'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1000&q=75',
      'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=1000&q=75',
    ],
    instagram: 'mladen.solo.live',
    technicalRider: ['power_220v', 'covered_stage', 'mixer_available'],
    publicGigs: [
      {
        id: 'demo-gig-7',
        date: toISODate(addDays(DEMO_TODAY, 6)),
        venue_name: 'Beach Bar Zen',
        city: 'Budva',
      },
      {
        id: 'demo-gig-8',
        date: toISODate(addDays(DEMO_TODAY, 13)),
        venue_name: 'Bar Citadella',
        city: 'Budva',
      },
    ],
    packages: [
      {
        id: 'pkg-ms-1',
        name: 'Beach Bar / Terasa Set',
        duration: '2-3 sata',
        price: 120,
        description: 'Akustična gitara + loop stanica, bez buke, idealno za zalazak sunca.',
      },
      {
        id: 'pkg-ms-2',
        name: 'Cjelovečernja svirka',
        duration: '4-5 sati',
        price: 200,
        description: 'Ex-Yu i strani rock evergreen blokovi uz želje gostiju.',
      },
    ],
    averageRating: 4.9,
    reviewCount: 1,
    isClaimed: true,
    createdBy: null,
    isDemo: true,
  },
]

interface Offset {
  day: number
  status: CalendarBlockStatus
  venue: string
}

const OFFSETS: Record<string, Offset[]> = {
  'demo-kafana-bend': [
    { day: 0, status: 'booked', venue: 'Kafana Tri Šešira' },
    { day: 3, status: 'booked', venue: 'Restoran Dunav' },
    { day: 7, status: 'pending', venue: 'Klub Plato' },
    { day: 8, status: 'booked', venue: 'Splav Kej' },
    { day: 14, status: 'booked', venue: 'Hotel Moskva' },
    { day: 21, status: 'pending', venue: 'Etno selo Moravac' },
  ],
  'demo-akusticni-duo': [
    { day: 1, status: 'pending', venue: 'Konoba Stari Grad' },
    { day: 4, status: 'booked', venue: 'Vinarija Tvrdoš' },
    { day: 9, status: 'booked', venue: 'Hotel Leotar' },
    { day: 16, status: 'pending', venue: 'Bar Platani' },
    { day: 23, status: 'booked', venue: 'Konoba Taverna' },
  ],
  'demo-dj-vuk': [
    { day: 2, status: 'booked', venue: 'Klub Barutana' },
    { day: 5, status: 'booked', venue: 'Klub Fabrika' },
    { day: 6, status: 'booked', venue: 'Kej Beach Bar' },
    { day: 12, status: 'pending', venue: 'Klub Hangar' },
    { day: 20, status: 'booked', venue: 'Privatna žurka' },
  ],
  'demo-mladen-solo': [
    { day: 3, status: 'pending', venue: 'Beach Bar Zen' },
    { day: 8, status: 'booked', venue: 'Konoba More' },
    { day: 15, status: 'booked', venue: 'Hotel Avala' },
    { day: 22, status: 'booked', venue: 'Bar Citadella' },
    { day: 29, status: 'pending', venue: 'Lounge Sunset' },
  ],
}

export function getMockBlocks(performerId: string): CalendarBlock[] {
  const today = new Date()
  return (OFFSETS[performerId] ?? []).map((o) => ({
    id: `mock-${performerId}-${o.day}`,
    performer_id: performerId,
    event_date: toISODate(addDays(today, o.day)),
    status: o.status,
    venue_name: o.venue,
    booking_id: null,
  }))
}

const MOCK_REVIEWS: Record<string, PerformerReviewItem[]> = {
  'demo-kafana-bend': [
    {
      id: 'rev-zs-1',
      rating: 5,
      comment: 'Podigli su cijelu salu od prve pjesme! Profesionalan pristup, došli na vrijeme sa svojim ozvučenjem.',
      createdAt: toISODate(addDays(DEMO_TODAY, -14)),
      reviewerName: 'Kafana Tri Šešira',
      reviewerCity: 'Beograd',
      reviewerRole: 'venue',
    },
    {
      id: 'rev-zs-2',
      rating: 5,
      comment: 'Svirali su nam na svadbi — svi gosti od 20 do 70 godina su bili na nogama do 4 ujutru.',
      createdAt: toISODate(addDays(DEMO_TODAY, -31)),
      reviewerName: 'Nikola i Jovana',
      reviewerCity: 'Novi Sad',
      reviewerRole: 'client',
    },
  ],
  'demo-akusticni-duo': [
    {
      id: 'rev-al-1',
      rating: 5,
      comment: 'Savršena atmosfera na terasi vinarije, čist vokal i odlično izbalansiran zvuk.',
      createdAt: toISODate(addDays(DEMO_TODAY, -10)),
      reviewerName: 'Vinarija Tvrdoš',
      reviewerCity: 'Trebinje',
      reviewerRole: 'venue',
    },
    {
      id: 'rev-al-2',
      rating: 5,
      comment: 'Divna komunikacija od prvog upita, gosti su oduševljeni repertoarom.',
      createdAt: toISODate(addDays(DEMO_TODAY, -27)),
      reviewerName: 'Marija P.',
      reviewerCity: 'Herceg Novi',
      reviewerRole: 'client',
    },
  ],
  'demo-dj-vuk': [
    {
      id: 'rev-dj-1',
      rating: 5,
      comment: 'Pun podijum čitavu noć! Odlično čita publiku i prelazi su bez greške.',
      createdAt: toISODate(addDays(DEMO_TODAY, -8)),
      reviewerName: 'Klub Fabrika',
      reviewerCity: 'Novi Sad',
      reviewerRole: 'venue',
    },
    {
      id: 'rev-dj-2',
      rating: 5,
      comment: 'Sjajan light show i vrhunski zvuk za 30. rođendan, svaka preporuka.',
      createdAt: toISODate(addDays(DEMO_TODAY, -22)),
      reviewerName: 'Stefan M.',
      reviewerCity: 'Beograd',
      reviewerRole: 'client',
    },
  ],
  'demo-mladen-solo': [
    {
      id: 'rev-ms-1',
      rating: 5,
      comment: 'Mladen sa loop stanicom zvuči kao cijeli bend — gosti su tražili bis tri puta.',
      createdAt: toISODate(addDays(DEMO_TODAY, -19)),
      reviewerName: 'Beach Bar Zen',
      reviewerCity: 'Budva',
      reviewerRole: 'venue',
    },
  ],
}

export function getMockReviews(performerId: string): PerformerReviewItem[] {
  return MOCK_REVIEWS[performerId] ?? []
}

export function getMockById(id: string): PerformerView | null {
  return MOCK_PERFORMERS.find((p) => p.id === id) ?? null
}
