import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Film,
  Layers,
  Loader2,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react'
import CreateCatalogPerformerModal from './CreateCatalogPerformerModal'
import PerformerCalendarManager from './PerformerCalendarManager'
import PerformerMediaUploader from './PerformerMediaUploader'
import PerformerProfileEditor from './PerformerProfileEditor'
import { fetchCuratedPerformers } from '../lib/performers'
import { formatDisplayPhone } from '../lib/messaging'
import { supabase } from '../lib/supabase'
import { navigate, performerPath } from '../lib/router'
import type { ClaimRequest, Profile } from '../types/database'

interface CuratedCatalogSectionProps {
  curatorUserId: string
}

type ManagedSubTab = 'profile' | 'media' | 'calendar'

async function fetchCatalogSnapshot(curatorUserId: string): Promise<{
  profiles: Profile[]
  claims: ClaimRequest[]
  error: string | null
}> {
  try {
    const profiles = await fetchCuratedPerformers(curatorUserId)
    if (profiles.length === 0) {
      return { profiles, claims: [], error: null }
    }
    const ids = profiles.map((p) => p.id)
    const { data: claims } = await supabase
      .from('claim_requests')
      .select('*')
      .in('performer_id', ids)
      .order('created_at', { ascending: false })
    return { profiles, claims: claims ?? [], error: null }
  } catch (e: unknown) {
    return {
      profiles: [],
      claims: [],
      error: e instanceof Error ? e.message : 'Greška pri učitavanju kataloga.',
    }
  }
}

export default function CuratedCatalogSection({ curatorUserId }: CuratedCatalogSectionProps) {
  const [catalogProfiles, setCatalogProfiles] = useState<Profile[]>([])
  const [claimRequests, setClaimRequests] = useState<ClaimRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTab, setEditingTab] = useState<ManagedSubTab>('profile')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const applySnapshot = useCallback(
    (res: { profiles: Profile[]; claims: ClaimRequest[]; error: string | null }) => {
      if (res.error) {
        setError(res.error)
      } else {
        setCatalogProfiles(res.profiles)
        setClaimRequests(res.claims)
        setError(null)
      }
      setLoading(false)
    },
    [],
  )

  const reloadData = useCallback(() => {
    void fetchCatalogSnapshot(curatorUserId).then(applySnapshot)
  }, [curatorUserId, applySnapshot])

  useEffect(() => {
    let cancelled = false
    fetchCatalogSnapshot(curatorUserId).then((res) => {
      if (!cancelled) applySnapshot(res)
    })
    return () => {
      cancelled = true
    }
  }, [curatorUserId, applySnapshot])

  async function handleDelete(profileId: string) {
    setDeletingId(profileId)
    setError(null)
    const { error: delErr } = await supabase
      .from('profiles')
      .delete()
      .eq('id', profileId)
      .eq('created_by', curatorUserId)

    if (delErr) {
      setError(`Nije moguće obrisati profil: ${delErr.message}`)
    } else {
      setCatalogProfiles((prev) => prev.filter((p) => p.id !== profileId))
      if (editingId === profileId) setEditingId(null)
      setConfirmDeleteId(null)
    }
    setDeletingId(null)
  }

  return (
    <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 shrink-0 text-amber-400" />
            <h2 className="text-base font-bold text-white">Katalog izvođača</h2>
            {catalogProfiles.length > 0 && (
              <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300 tabular-nums">
                {catalogProfiles.length}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-white/55">
            Dodaj više regionalnih bendova, pjevača i DJ-eva unaprijed kao nepreuzete profile.
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => setCreateOpen(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110"
        >
          <Plus className="h-3.5 w-3.5" />
          Dodaj izvođača
        </motion.button>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-400">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
        </div>
      ) : catalogProfiles.length === 0 ? (
        <p className="rounded-xl border border-white/[0.06] bg-[#070A10]/60 px-3.5 py-3 text-xs text-white/55">
          Još nemaš dodatih katalog profila. Klikni <strong className="text-amber-300">„Dodaj izvođača“</strong> da uneseš prve bendove i DJ-eve iz regiona.
        </p>
      ) : (
        <div className="space-y-2.5">
          {catalogProfiles.map((item) => {
            const isExpanded = editingId === item.id
            const formattedPhone = formatDisplayPhone(item.phone_whatsapp)
            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#070A10]/65"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-white">{item.full_name}</p>
                      {!item.is_claimed && (
                        <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                          Nepreuzet
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-white/55">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-amber-400" />
                        {item.city}
                      </span>
                      {formattedPhone && (
                        <span className="inline-flex items-center gap-1 tabular-nums text-emerald-400/90">
                          <Phone className="h-3 w-3" />
                          {formattedPhone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate(performerPath(item.id))}
                      title="Otvori javni profil"
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-white/80 transition hover:border-amber-500/40 hover:text-amber-300"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Otvori
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(isExpanded ? null : item.id)
                        setEditingTab('profile')
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                        isExpanded
                          ? 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                          : 'border-white/[0.08] bg-white/[0.04] text-white/80 hover:border-amber-500/40'
                      }`}
                    >
                      Uredi
                      {isExpanded ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>

                    {item.id !== curatorUserId &&
                      (confirmDeleteId === item.id ? (
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => void handleDelete(item.id)}
                          className="rounded-lg bg-rose-500 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50"
                        >
                          {deletingId === item.id ? '...' : 'Potvrdi'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`Obriši ${item.full_name}`}
                          className="rounded-lg border border-white/[0.08] bg-white/[0.04] p-1.5 text-white/45 transition hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ))}
                  </div>
                </div>

                {/* Prošireni editor za izabrani katalog profil */}
                {isExpanded && (
                  <div className="space-y-3 border-t border-white/[0.08] bg-[#0B0F18] p-3">
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/[0.08] bg-[#070A10] p-1">
                      {(
                        [
                          { id: 'profile', label: 'Podaci', icon: UserCog },
                          { id: 'media', label: 'Video/Slike', icon: Film },
                          { id: 'calendar', label: 'Kalendar', icon: CalendarDays },
                        ] as const
                      ).map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setEditingTab(id)}
                          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-semibold transition ${
                            editingTab === id
                              ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950'
                              : 'text-white/60 hover:text-white'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {label}
                        </button>
                      ))}
                    </div>

                    {editingTab === 'profile' && (
                      <PerformerProfileEditor
                        key={item.id}
                        profile={item}
                        isCuratedProfile
                        onSaved={() => reloadData()}
                      />
                    )}
                    {editingTab === 'media' && <PerformerMediaUploader performerId={item.id} />}
                    {editingTab === 'calendar' && (
                      <PerformerCalendarManager performerId={item.id} />
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Pristigli zahtjevi za preuzimanje profila */}
      {claimRequests.length > 0 && (
        <div className="space-y-2 border-t border-white/[0.08] pt-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Zahtjevi za preuzimanje profila ({claimRequests.length})
          </p>
          <ul className="space-y-2">
            {claimRequests.map((req) => (
              <li
                key={req.id}
                className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{req.performer_name_snapshot}</span>
                  <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    {req.status === 'pending' ? 'Na čekanju' : req.status}
                  </span>
                </div>
                <p className="mt-1 text-white/80">
                  Kontakt: <strong className="text-amber-200">{req.contact_instagram_or_phone}</strong>
                  {req.contact_email ? ` · ${req.contact_email}` : ''}
                </p>
                {req.note && <p className="mt-1 text-[11px] text-white/60">„{req.note}“</p>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <AnimatePresence>
        {createOpen && (
          <CreateCatalogPerformerModal
            curatorUserId={curatorUserId}
            onCreated={() => reloadData()}
            onClose={() => setCreateOpen(false)}
          />
        )}
      </AnimatePresence>
    </section>
  )
}
