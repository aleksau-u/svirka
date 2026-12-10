import { Phone } from 'lucide-react'
import {
  normalizeRegionalPhone,
  REGIONAL_COUNTRIES,
  type RegionalCountryCode,
} from '../lib/messaging'

interface RegionalPhoneInputProps {
  countryCode: RegionalCountryCode
  localNumber: string
  onCountryCodeChange: (code: RegionalCountryCode) => void
  onLocalNumberChange: (value: string) => void
  label?: string
  accent?: 'amber' | 'cyan'
  id?: string
}

export default function RegionalPhoneInput({
  countryCode,
  localNumber,
  onCountryCodeChange,
  onLocalNumberChange,
  label = 'Broj telefona (Viber / WhatsApp)',
  accent = 'amber',
  id,
}: RegionalPhoneInputProps) {
  const selectedCountry =
    REGIONAL_COUNTRIES.find((c) => c.code === countryCode) ?? REGIONAL_COUNTRIES[0]
  const normalized = normalizeRegionalPhone(countryCode, localNumber)

  const focusClass =
    accent === 'amber'
      ? 'focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20'
      : 'focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20'
  const iconColor = accent === 'amber' ? 'text-amber-400' : 'text-cyan-400'

  return (
    <div className="block">
      <label htmlFor={id} className="mb-1 flex items-center gap-1.5 text-xs text-white/60">
        <Phone className={`h-3.5 w-3.5 ${iconColor}`} />
        <span>{label}</span>
      </label>

      <div className="flex gap-2">
        <select
          aria-label="Pozivni broj države"
          value={countryCode}
          onChange={(e) => onCountryCodeChange(e.target.value as RegionalCountryCode)}
          className={`w-[138px] shrink-0 rounded-xl border border-white/[0.08] bg-[#0F141F] px-2.5 py-2.5 text-xs font-medium text-white outline-none transition ${focusClass}`}
        >
          {REGIONAL_COUNTRIES.map((country) => (
            <option key={country.code} value={country.code}>
              {country.flag} {country.name} (+{country.code})
            </option>
          ))}
        </select>

        <input
          id={id}
          type="tel"
          inputMode="tel"
          value={localNumber}
          onChange={(e) => onLocalNumberChange(e.target.value)}
          placeholder={selectedCountry.placeholder}
          className={`w-full min-w-0 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm tabular-nums text-white outline-none transition placeholder:text-white/30 ${focusClass}`}
        />
      </div>

      {localNumber.trim() && (
        <p className="mt-1 text-[11px] text-white/45 tabular-nums">
          {normalized ? (
            <>
              Direktan link: <span className="font-medium text-emerald-400">+{normalized}</span>
            </>
          ) : (
            <span className="text-rose-400">Unesi bar 6 cifara lokalnog broja (početna 0 se briše automatski).</span>
          )}
        </p>
      )}
    </div>
  )
}
