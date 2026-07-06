import { useState } from 'react'

import { SearchField } from '@/components/ui/search-field'
import { useI18n } from '@/i18n'
import type { EnvVarInfo } from '@/types/hermes'

import { isKeyVar, ProviderKeyRows } from './credential-key-ui'
import { useEnvCredentials } from './env-credentials'
import { providerGroup, providerMeta, providerPriority } from './helpers'
import { LoadingState, SettingsContent } from './primitives'

export const PROVIDER_VIEWS = ['keys'] as const

export type ProviderView = (typeof PROVIDER_VIEWS)[number]

const HIDDEN_PROVIDER_KEY_NAMES = new Set(['Nous Portal'])

// Group the env catalog by provider — one ListRow per vendor plus optional
// advanced overrides (base URL, region, etc.). Groups without a key field are
// skipped.
//
// Grouping key precedence:
//   1. Backend `provider_label` / `provider` (from the unified provider catalog
//      in hermes_cli/provider_catalog.py) — the SAME provider identity
//      `hermes model` uses. This is authoritative: a provider tagged by the
//      backend always renders a card, even with no PROVIDER_GROUPS row.
//   2. Desktop prefix match (`providerGroup`) — legacy fallback for provider
//      env vars that predate the backend tagging.
// Only entries that resolve to neither (the "Other" bucket) are skipped.
function buildProviderKeyGroups(vars: Record<string, EnvVarInfo>): ProviderKeyGroup[] {
  const buckets = new Map<string, [string, EnvVarInfo][]>()

  for (const [key, info] of Object.entries(vars)) {
    if (info.category !== 'provider') {
      continue
    }

    // Prefer the backend-supplied provider label/id so the Keys tab groups by
    // the same identity the CLI picker uses; fall back to the prefix guess.
    const name = info.provider_label?.trim() || info.provider?.trim() || providerGroup(key)

    if (name === 'Other' || HIDDEN_PROVIDER_KEY_NAMES.has(name)) {
      continue
    }

    buckets.set(name, [...(buckets.get(name) ?? []), [key, info]])
  }

  const groups: ProviderKeyGroup[] = []

  for (const [name, entries] of buckets) {
    const primary = entries.find(([k, i]) => !i.advanced && isKeyVar(k, i)) ?? entries.find(([k, i]) => isKeyVar(k, i))

    if (!primary) {
      continue
    }

    // Presentation overlay (priority, blurb, docs) is keyed by the prefix-based
    // group name; when the backend introduced this provider it may have no
    // overlay entry, so fall back to the backend/env metadata for display.
    const meta = providerMeta(name)

    groups.push({
      // Advanced = the provider's non-key knobs (base URL, region, deployment).
      // Skip redundant alias key vars (e.g. ANTHROPIC_TOKEN vs ANTHROPIC_API_KEY)
      // so we never render a second "Paste key" input — unless one is already
      // set, in which case keep it visible so it stays clearable.
      advanced: entries
        .filter(([k, i]) => k !== primary[0] && (!isKeyVar(k, i) || i.is_set))
        .sort(([a], [b]) => a.localeCompare(b)),
      description: meta?.description ?? primary[1].description,
      hasAnySet: entries.some(([, i]) => i.is_set),
      name,
      primary,
      priority: providerPriority(name)
    })
  }

  return groups.sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name))
}

function NoProviderKeys() {
  const { t } = useI18n()

  return (
    <div className="grid min-h-32 place-items-center px-4 py-8 text-center text-[length:var(--conversation-caption-font-size)] text-muted-foreground">
      {t.settings.providers.noProviderKeys}
    </div>
  )
}

export function ProvidersSettings() {
  const { t } = useI18n()
  const { rowProps, vars } = useEnvCredentials()
  const [openProvider, setOpenProvider] = useState<null | string>(null)
  const [keyQuery, setKeyQuery] = useState('')

  if (!vars) {
    return <LoadingState label={t.settings.providers.loading} />
  }

  const keyGroups = buildProviderKeyGroups(vars)
  const q = keyQuery.trim().toLowerCase()

  const visibleGroups = q
    ? keyGroups.filter(group => {
        const haystack = [group.name, group.description ?? '', group.primary[0], ...group.advanced.map(([k]) => k)]

        return haystack.some(s => s.toLowerCase().includes(q))
      })
    : keyGroups

  return (
    <SettingsContent>
      {keyGroups.length > 0 ? (
        <div className="grid gap-3">
          <SearchField
            aria-label={t.settings.providers.searchKeys}
            containerClassName="w-full"
            onChange={setKeyQuery}
            placeholder={t.settings.providers.searchKeys}
            value={keyQuery}
          />
          {visibleGroups.length > 0 ? (
            <div className="grid gap-2">
              {visibleGroups.map(group => (
                <ProviderKeyRows
                  expanded={openProvider === group.name}
                  group={group}
                  key={group.name}
                  onExpand={() => setOpenProvider(group.name)}
                  onToggle={() => setOpenProvider(prev => (prev === group.name ? null : group.name))}
                  rowProps={rowProps}
                />
              ))}
            </div>
          ) : (
            <div className="grid min-h-24 place-items-center px-4 py-6 text-center text-[length:var(--conversation-caption-font-size)] text-muted-foreground">
              {t.settings.providers.noKeysMatch}
            </div>
          )}
        </div>
      ) : (
        <NoProviderKeys />
      )}
    </SettingsContent>
  )
}

interface ProviderKeyGroup {
  advanced: [string, EnvVarInfo][]
  description?: string
  hasAnySet: boolean
  name: string
  primary: [string, EnvVarInfo]
  priority: number
}
