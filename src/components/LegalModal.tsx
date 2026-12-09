import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Copy, FileText, Mail, ShieldCheck, Trash2, X } from 'lucide-react'

export type LegalTab = 'terms' | 'privacy' | 'contact'

interface LegalModalProps {
  open: boolean
  initialTab: LegalTab
  onClose: () => void
}

const SUPPORT_EMAIL = 'podrska@svirka.app'
const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 400, damping: 30 }

const TABS: { id: LegalTab; label: string; icon: typeof FileText }[] = [
  { id: 'terms', label: 'Uslovi', icon: FileText },
  { id: 'privacy', label: 'Privatnost', icon: ShieldCheck },
  { id: 'contact', label: 'Kontakt', icon: Mail },
]

export default function LegalModal({ open, initialTab, onClose }: LegalModalProps) {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="legal-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-modal-title"
            initial={{ opacity: 0, y: 36, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-3xl border border-white/[0.08] bg-[#0F141F]/95 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:rounded-3xl"
          >
            {/* Zaglavlje */}
            <div className="shrink-0 border-b border-white/[0.08] px-5 pb-3.5 pt-4">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15 sm:hidden" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <img src="/logo.svg" alt="Svirka" className="h-7 w-7 object-contain" />
                  <div>
                    <h2 id="legal-modal-title" className="text-base font-bold text-white">
                      {activeTab === 'terms'
                        ? 'Uslovi korišćenja'
                        : activeTab === 'privacy'
                          ? 'Politika privatnosti'
                          : 'Kontakt i podrška'}
                    </h2>
                    <p className="text-[11px] text-white/50">Svirka · Posljednje ažuriranje: 2026.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Zatvori"
                  className="rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-white/65 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Tabovi */}
              <div
                role="tablist"
                aria-label="Pravni dokumenti i podrška"
                className="mt-3.5 grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-[#070A10]/80 p-1"
              >
                {TABS.map(({ id, label, icon: Icon }) => {
                  const active = activeTab === id
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(id)}
                      className={`relative flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                        active ? 'text-slate-950' : 'text-white/60 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="legal-modal-tab-pill"
                          transition={SPRING_TRANSITION}
                          className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-600 shadow-md shadow-cyan-500/20"
                        />
                      )}
                      <Icon className="relative z-10 h-3.5 w-3.5" />
                      <span className="relative z-10">{label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Sadržaj */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-white/75">
              {activeTab === 'terms' && (
                <>
                  <section className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-white">1. Namjena platforme (0% provizije)</h3>
                    <p>
                      <strong className="text-white">Svirka</strong> je digitalna platforma za
                      direktno povezivanje muzičkih izvođača (bendova, pjevača, akustičnih sastava i
                      DJ-eva) sa organizatorima događaja (ugostiteljskim objektima, klubovima i
                      privatnim licima). Svirka ne naplaćuje posredničku proviziju od dogovorenih
                      nastupa.
                    </p>
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-white">2. Direktan dogovor i odgovornost</h3>
                    <p>
                      Svi detalji nastupa — cijena, trajanje, oprema, prevoz i eventualno otkazivanje
                      — dogovaraju se direktno između izvođača i organizatora putem aplikacije,
                      WhatsAppa ili Vibera. Svirka nije ugovorna strana niti posreduje u finansijskim
                      transakcijama između korisnika.
                    </p>
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-white">3. Sadržaj i tačnost profila</h3>
                    <p>
                      Korisnici su odgovorni za tačnost unesenih podataka (grad, slobodnih datuma u
                      kalendaru, okvirnih cijena i kontakt telefona), kao i za to da imaju pravo na
                      objavljivanje fotografija i video linkova na svom profilu. Zabranjeno je
                      kreiranje lažnih profila, slanje neželjenih poruka (spam) i zloupotreba
                      sistema verifikovanih recenzija.
                    </p>
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-white">4. Ograničenje i uklanjanje naloga</h3>
                    <p>
                      Zadržavamo pravo da uklonimo sadržaj ili suspendujemo naloge koji krše ove
                      uslove, objavljuju neprimjeren sadržaj ili obmanjuju druge korisnike platforme.
                    </p>
                  </section>
                </>
              )}

              {activeTab === 'privacy' && (
                <>
                  <section className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-white">1. Koje podatke prikupljamo</h3>
                    <p>
                      Pri kreiranju naloga putem emaila ili{' '}
                      <strong className="text-white">Google prijave (Google OAuth)</strong>{' '}
                      prikupljamo osnovne podatke za autentifikaciju: vašu email adresu, ime i
                      profilnu sliku (ako se prijavite preko Google naloga). Dodatno čuvamo samo
                      podatke koje dobrovoljno unesete u profil: ulogu (izvođač, lokal ili privatni
                      organizator), grad, opcioni WhatsApp/Viber broj, opis nastupa, repertoar,
                      kalendar zauzetosti, fotografije/video linkove, poslate upite i verifikovane
                      recenzije.
                    </p>
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-white">2. Kako koristimo vaše podatke</h3>
                    <p>
                      Podatke koristimo isključivo za pružanje funkcionalnosti aplikacije Svirka:
                      prikaz javnog EPK profila izvođača na pretrazi i mapi, slanje i prihvatanje
                      booking upita, objavu otvorenih svirki/SOS oglasa i direktan kontakt putem
                      WhatsApp/Viber linkova.{' '}
                      <strong className="text-white">
                        Vaše lične podatke nikada ne prodajemo niti ustupamo trećim stranama u
                        marketinške svrhe.
                      </strong>
                    </p>
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-white">3. Pohrana i sigurnost</h3>
                    <p>
                      Podaci se čuvaju u zaštićenoj{' '}
                      <strong className="text-white">Supabase (PostgreSQL)</strong> infrastrukturi uz
                      HTTPS enkripciju i Row Level Security (RLS) pravila pristupa. Lokalna memorija
                      pretraživača (`localStorage` / `sessionStorage`) koristi se isključivo za
                      tehničke postavke (sačuvani omiljeni izvođači, prikaz intro ekrana i PWA
                      instalacioni baner).
                    </p>
                  </section>

                  <section className="space-y-1.5 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-3.5">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-cyan-200">
                      <Trash2 className="h-4 w-4 text-cyan-400" />
                      4. Izmjena i brisanje naloga i podataka
                    </h3>
                    <p className="text-white/80">
                      Svoje profilne podatke možete urediti u bilo kom trenutku u tabu{' '}
                      <strong className="text-white">Profil</strong>. Trajno brisanje naloga i svih
                      povezanih podataka (profila, kalendara, fotografija i upita) možete zatražiti
                      slanjem kratkog emaila na{' '}
                      <a
                        href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Zahtjev za brisanje Svirka naloga')}`}
                        className="font-semibold text-cyan-300 underline decoration-cyan-400/50 underline-offset-2"
                      >
                        {SUPPORT_EMAIL}
                      </a>{' '}
                      sa adrese na kojoj je nalog registrovan. Zahtjeve obrađujemo najkasnije u roku
                      od 48 sati.
                    </p>
                  </section>
                </>
              )}

              {activeTab === 'contact' && (
                <div className="space-y-3.5">
                  <p>
                    Imaš pitanje, prijedlog za novu opciju, tehnički problem ili želiš da obrišemo
                    tvoj nalog? Javi nam se direktno i odgovaramo u najkraćem roku.
                  </p>

                  <div className="rounded-2xl border border-white/[0.08] bg-[#070A10]/70 p-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-white/45">
                      Email podrške
                    </p>
                    <p className="mt-1 text-base font-bold text-cyan-300">{SUPPORT_EMAIL}</p>
                    <p className="mt-1 text-[11px] text-white/55">
                      Prosječno vrijeme odgovora: do 24h (zahtjevi za brisanje naloga do 48h).
                    </p>

                    <div className="mt-3.5 flex flex-wrap gap-2">
                      <a
                        href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Svirka — Podrška')}`}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Pošalji email
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleCopyEmail()}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.05] px-3.5 py-2.5 text-xs font-semibold text-white/85 transition hover:border-cyan-500/40 hover:bg-white/10"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            Kopirano
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-cyan-400" />
                            Kopiraj
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-amber-500/25 bg-amber-500/8 p-3.5 text-white/75">
                    <p className="font-semibold text-amber-300">Za izvođače i lokale</p>
                    <p className="mt-1">
                      Ako želiš pomoć pri podešavanju EPK profila, dodavanju paketa nastupa ili
                      prijavi neispravnog oglasa, slobodno napiši naziv benda ili lokala u poruci.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Donje dugme */}
            <div className="shrink-0 border-t border-white/[0.08] px-5 py-3">
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] py-2.5 text-xs font-semibold text-white/85 transition hover:bg-white/10"
              >
                Zatvori
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
