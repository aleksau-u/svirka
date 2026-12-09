export const config = {
  runtime: 'edge',
}

interface OgData {
  title: string
  description: string
  image: string
  url: string
}

interface DemoMeta {
  fullName: string
  city: string
  lineupLabel: string
  genres: string[]
  startingPrice: number
  image: string
  rating: number
  reviewCount: number
}

const DEMO_PERFORMERS: Record<string, DemoMeta> = {
  'demo-kafana-bend': {
    fullName: 'Bend „Zlatna Šljiva“',
    city: 'Beograd',
    lineupLabel: 'Bend',
    genres: ['Narodna/Kafana', 'Ex-Yu'],
    startingPrice: 450,
    image:
      'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80',
    rating: 4.9,
    reviewCount: 2,
  },
  'demo-akusticni-duo': {
    fullName: 'Ana & Luka Akustik',
    city: 'Trebinje',
    lineupLabel: 'Duo',
    genres: ['Akustika', 'Pop/Rock'],
    startingPrice: 180,
    image:
      'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1200&q=80',
    rating: 5.0,
    reviewCount: 2,
  },
  'demo-dj-vuk': {
    fullName: 'DJ Nemanja Vuk',
    city: 'Novi Sad',
    lineupLabel: 'DJ',
    genres: ['DJ / House', 'Pop/Rock'],
    startingPrice: 250,
    image:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
    rating: 4.8,
    reviewCount: 2,
  },
  'demo-mladen-solo': {
    fullName: 'Mladen Solo Live',
    city: 'Budva',
    lineupLabel: 'Solo',
    genres: ['Ex-Yu', 'Akustika', 'Pop/Rock'],
    startingPrice: 120,
    image:
      'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1200&q=80',
    rating: 4.9,
    reviewCount: 1,
  },
}

const LINEUP_LABELS: Record<string, string> = {
  solo: 'Solo izvođač',
  duo: 'Duo',
  band: 'Bend',
  dj: 'DJ',
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function resolveAbsoluteImage(image: string | null | undefined, origin: string): string {
  if (!image) return `${origin}/icon-512.png`
  if (image.startsWith('http://') || image.startsWith('https://')) return image
  if (image.startsWith('/')) return `${origin}${image}`
  return `${origin}/${image}`
}

function getEnvVar(name: string): string | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
  return proc?.env?.[name]
}

interface ProfileApiRow {
  id: string
  full_name: string
  city: string
  avatar_url: string | null
  performer_details:
    | {
        bio: string | null
        genres: string[] | null
        lineup_type: string | null
        starting_price: number | null
        gallery_urls: string[] | null
        has_own_sound: boolean | null
      }
    | {
        bio: string | null
        genres: string[] | null
        lineup_type: string | null
        starting_price: number | null
        gallery_urls: string[] | null
        has_own_sound: boolean | null
      }[]
    | null
}

async function fetchSupabaseOg(id: string, origin: string, pageUrl: string): Promise<OgData | null> {
  const supabaseUrl = getEnvVar('VITE_SUPABASE_URL') || getEnvVar('SUPABASE_URL')
  const supabaseKey = getEnvVar('VITE_SUPABASE_ANON_KEY') || getEnvVar('SUPABASE_ANON_KEY')
  if (!supabaseUrl || !supabaseKey) return null

  const headers = {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
    Accept: 'application/json',
  }

  const profileEndpoint = `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}&role=eq.performer&select=id,full_name,city,avatar_url,performer_details(bio,genres,lineup_type,starting_price,gallery_urls,has_own_sound)&limit=1`
  const reviewsEndpoint = `${supabaseUrl}/rest/v1/reviews?performer_id=eq.${encodeURIComponent(id)}&select=rating`

  try {
    const [profileRes, reviewsRes] = await Promise.all([
      fetch(profileEndpoint, { headers }),
      fetch(reviewsEndpoint, { headers }),
    ])

    if (!profileRes.ok) return null
    const rows = (await profileRes.json()) as ProfileApiRow[]
    const profile = rows[0]
    if (!profile) return null

    const details = Array.isArray(profile.performer_details)
      ? profile.performer_details[0]
      : profile.performer_details

    let ratingText = ''
    if (reviewsRes.ok) {
      const reviews = (await reviewsRes.json()) as { rating: number }[]
      if (reviews.length > 0) {
        const avg = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
        ratingText = `★ ${avg.toFixed(1)} (${reviews.length})`
      }
    }

    const parts: string[] = []
    if (details?.lineup_type && LINEUP_LABELS[details.lineup_type]) {
      parts.push(LINEUP_LABELS[details.lineup_type])
    }
    if (details?.genres && details.genres.length > 0) {
      parts.push(details.genres.slice(0, 3).join(', '))
    }
    if (typeof details?.starting_price === 'number' && details.starting_price > 0) {
      parts.push(`od ${details.starting_price} €`)
    }
    if (ratingText) {
      parts.push(ratingText)
    }

    const metaLine = parts.join(' · ')
    const cta = 'Provjeri slobodne termine i pošalji direktan upit bez provizije.'
    const description = metaLine
      ? `${metaLine} — ${cta}`
      : details?.bio?.trim().slice(0, 160) || cta

    const primaryImage = details?.gallery_urls?.[0] || profile.avatar_url
    return {
      title: profile.city
        ? `${profile.full_name} — ${profile.city} | Svirka`
        : `${profile.full_name} | Svirka`,
      description,
      image: resolveAbsoluteImage(primaryImage, origin),
      url: pageUrl,
    }
  } catch {
    return null
  }
}

function renderHtml(og: OgData): string {
  const title = escapeHtml(og.title)
  const description = escapeHtml(og.description)
  const image = escapeHtml(og.image)
  const url = escapeHtml(og.url)

  return `<!doctype html>
<html lang="sr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#070A10" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="profile" />
    <meta property="og:site_name" content="Svirka" />
    <meta property="og:locale" content="sr_RS" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:url" content="${url}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
  </head>
  <body style="margin:0;background:#070A10;color:#F8FAFC;font-family:system-ui,-apple-system,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;">
    <main style="max-width:420px;width:100%;background:#0F141F;border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:24px;text-align:center;">
      <h1 style="margin:0 0 8px;font-size:20px;">${title}</h1>
      <p style="margin:0 0 20px;font-size:14px;color:rgba(248,250,252,0.7);line-height:1.5;">${description}</p>
      <a href="${url}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:linear-gradient(90deg,#22D3EE,#2563EB);color:#020617;font-weight:700;text-decoration:none;font-size:14px;">Otvori profil na Svirka</a>
    </main>
  </body>
</html>`
}

export default async function handler(request: Request): Promise<Response> {
  const reqUrl = new URL(request.url)
  const origin = reqUrl.origin
  const id = (reqUrl.searchParams.get('id') || '').trim()
  const pageUrl = id ? `${origin}/performer/${encodeURIComponent(id)}` : origin

  let og: OgData = {
    title: 'Svirka — Bukiraj bend, pjevača ili DJ-a direktno',
    description:
      'Provjeri slobodne termine, poslušaj nastupe i pošalji direktan upit izvođačima bez provizije.',
    image: `${origin}/icon-512.png`,
    url: pageUrl,
  }

  const demo = DEMO_PERFORMERS[id]
  if (demo) {
    og = {
      title: `${demo.fullName} — ${demo.city} | Svirka`,
      description: `${demo.lineupLabel} · ${demo.genres.join(', ')} · od ${demo.startingPrice} € · ★ ${demo.rating.toFixed(1)} (${demo.reviewCount}) — Provjeri slobodne termine i pošalji direktan upit bez provizije.`,
      image: demo.image,
      url: pageUrl,
    }
  } else if (UUID_REGEX.test(id)) {
    const dynamicOg = await fetchSupabaseOg(id, origin, pageUrl)
    if (dynamicOg) {
      og = dynamicOg
    }
  }

  return new Response(renderHtml(og), {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
    },
  })
}
