import { useState, useEffect, useRef, useCallback } from 'react'
import { useDatabase } from './useDatabase'
import './styles.css'

const INSTAGRAM_URL = 'https://www.instagram.com/jonathan_sykler/'
const SHOUTOUT_THRESHOLD = 3000

const STATUS_OPTIONS = [
  { value: 'ny', label: 'Ny', color: '#6B7280', icon: '○' },
  { value: 'kontaktet', label: 'Kontaktet', color: '#3B82F6', icon: '◐' },
  { value: 'venter', label: 'Venter svar', color: '#F59E0B', icon: '◑' },
  { value: 'ja', label: 'Ja!', color: '#10B981', icon: '●' },
  { value: 'nei', label: 'Avslått', color: '#EF4444', icon: '✕' },
  { value: 'kanskje', label: 'Kanskje', color: '#8B5CF6', icon: '◒' },
]

const REGIONS = [
  'Namdalen', 'Trøndelag (annet)', 'Nordland', 'Helgeland',
  'Møre og Romsdal', 'Vestland', 'Rogaland', 'Agder',
  'Vestfold/Telemark', 'Viken', 'Oslo', 'Innlandet', 'Troms/Finnmark',
]

const USER_COLORS = ['#2E6B4F', '#3B82F6', '#8B5CF6', '#D97706', '#DC2626', '#0891B2']

// ─── BRREG ──────────────────────────────────────────────────────────
const searchBRREG = async (query) => {
  if (!query || query.length < 2) return []
  try {
    const res = await fetch(`https://data.brreg.no/enhetsregisteret/api/enheter?navn=${encodeURIComponent(query)}&size=8&konkurs=false`)
    if (!res.ok) return []
    const data = await res.json()
    if (!data._embedded?.enheter) return []
    return data._embedded.enheter.map((e) => ({
      orgnr: e.organisasjonsnummer, name: e.navn,
      municipality: e.forretningsadresse?.kommune || e.postadresse?.kommune || '',
      address: e.forretningsadresse?.adresse?.join(', ') || '',
      postalCode: e.forretningsadresse?.postnummer || '',
      city: e.forretningsadresse?.poststed || '',
      industry: e.naeringskode1?.beskrivelse || '',
    }))
  } catch { return [] }
}

// ─── Email generator ────────────────────────────────────────────────
const generateEmail = (sponsor, amount, customNote) => {
  const contactName = sponsor.contact || ''
  const companyName = sponsor.name || 'bedriften deres'
  const greeting = contactName ? `Hei ${contactName}` : 'Hei'
  const amountNum = parseInt(amount) || 0
  const shoutoutLine = amountNum >= SHOUTOUT_THRESHOLD
    ? `\nSom takk for bidraget vil ${companyName} få en egen shoutout i et innlegg på Instagram-kontoen vår @jonathan_sykler, der vi dokumenterer hele turen.\n` : ''
  return `${greeting},

Vi er Kristoffer og Jonathan – far og sønn fra Namdalen. Denne sommeren gjør vi noe vi har drømt om lenge: vi skal sykle Norge på langs, fra Lindesnes til Nordkapp.

Men dette handler om mye mer enn bare sykling. All innsamling fra prosjektet går direkte og uavkortet til Mental Helse. Pengene skal blant annet brukes på tiltak rettet mot ungdom i Namdalen – med fokus på å lære dem teknikker for å stå robust i tunge tider. Det er en sak som ligger oss nært, og vi ønsker å bruke turen til å skape oppmerksomhet og samle inn mest mulig.

${customNote ? customNote + '\n' : ''}Vi henvender oss til ${companyName} fordi vi tror dere kan være en god støttespiller for prosjektet. Ethvert bidrag – stort eller lite – går uavkortet til Mental Helse. Ingen av pengene dekker våre egne kostnader.
${shoutoutLine}
Vi dokumenterer hele turen aktivt på sosiale medier og regner med god mediedekning langs ruta. Følg oss gjerne på Instagram: ${INSTAGRAM_URL}

Vi legger ved et bilde av oss – dette er et ekte far-og-sønn-prosjekt, og vi gleder oss enormt!

Kan vi ta en uforpliktende prat om dette? Vi er fleksible og kommer gjerne innom for en kopp kaffe.

Vennlig hilsen,
Kristoffer og Jonathan
Norge på langs for Mental Helse 🚴‍♂️`
}

// ─── Small components ───────────────────────────────────────────────
function UserAvatar({ user, size = 24 }) {
  return <div className="user-avatar" style={{ background: user.color, width: size, height: size, fontSize: size * 0.45, lineHeight: `${size}px` }}>{user.name[0]}</div>
}

function AmountBadge({ amount }) {
  const num = parseInt(amount) || 0
  if (!num) return null
  const hs = num >= SHOUTOUT_THRESHOLD
  return <span className={`amount-badge ${hs ? 'shoutout' : ''}`}>
    kr {num.toLocaleString('nb-NO')}{hs && ' · 📸 Shoutout'}</span>
}

function StatusBadge({ status, onChange }) {
  const s = STATUS_OPTIONS.find(o => o.value === status) || STATUS_OPTIONS[0]
  return <select value={status} onChange={e => onChange(e.target.value)} className="status-badge"
    style={{ background: s.color + '14', color: s.color, borderColor: s.color + '35' }}>
    {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.icon} {o.label}</option>)}
  </select>
}

// ─── Login Screen ───────────────────────────────────────────────────
function LoginScreen({ users, onLogin, onCreateUser }) {
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)

  return (
    <div className="login-container">
      <div className="login-card">
        <div style={{ fontSize: 48, marginBottom: 12 }}>🚴‍♂️</div>
        <h1 className="login-title">Norge på langs</h1>
        <p className="login-subtitle">Sponsorhåndtering · <strong>Mental Helse</strong></p>

        {users.length > 0 && <div className="login-users-section">
          <p className="form-label">Logg inn som</p>
          <div className="login-users-list">
            {users.map(u => (
              <button key={u.id} onClick={() => onLogin(u)} className="login-user-btn">
                <UserAvatar user={u} size={32} />
                <span>{u.name}</span>
              </button>
            ))}
          </div>
        </div>}

        <div className="login-create-section" style={{ borderTop: users.length > 0 ? '1px solid var(--border-light)' : 'none', paddingTop: users.length > 0 ? 20 : 0 }}>
          {!creating ? (
            <button onClick={() => setCreating(true)} className="btn-secondary" style={{ width: '100%' }}>+ Opprett ny bruker</button>
          ) : (
            <div>
              <p className="form-label">Ny bruker</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Skriv inn navn..."
                  autoFocus onKeyDown={e => { if (e.key === 'Enter' && newName.trim()) onCreateUser(newName.trim()) }}
                  className="login-input" />
                <button onClick={() => newName.trim() && onCreateUser(newName.trim())} className="btn-primary" disabled={!newName.trim()}>Opprett</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── BRREG Search Input ─────────────────────────────────────────────
function BrregSearchInput({ onSelect, initialValue = '' }) {
  const [query, setQuery] = useState(initialValue)
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [showDD, setShowDD] = useState(false)
  const dbRef = useRef(null)
  const cRef = useRef(null)

  useEffect(() => {
    const h = e => { if (cRef.current && !cRef.current.contains(e.target)) setShowDD(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const doSearch = useCallback((val) => {
    if (dbRef.current) clearTimeout(dbRef.current)
    if (val.length < 2) { setResults([]); setShowDD(false); return }
    setLoading(true)
    dbRef.current = setTimeout(async () => {
      const res = await searchBRREG(val); setResults(res); setShowDD(res.length > 0); setLoading(false)
    }, 300)
  }, [])

  return (
    <div ref={cRef} style={{ position: 'relative' }}>
      <div style={{ position: 'relative' }}>
        <input value={query} onChange={e => { setQuery(e.target.value); doSearch(e.target.value); onSelect({ name: e.target.value, fromBrreg: false }) }}
          onFocus={() => results.length > 0 && setShowDD(true)} placeholder="Søk i Brønnøysundregistrene..." autoFocus style={{ paddingRight: 36 }} />
        {loading && <div className="spinner-small" />}
      </div>
      {showDD && <div className="brreg-dropdown">
        {results.map(r => (
          <button key={r.orgnr} className="brreg-item" onClick={() => { setQuery(r.name); setShowDD(false); onSelect({ ...r, fromBrreg: true }) }}>
            <div className="brreg-item-name">{r.name}</div>
            <div className="brreg-item-meta">Org.nr: {r.orgnr}{r.municipality && <> · {r.municipality}</>}{r.industry && <> · {r.industry}</>}</div>
            {r.address && <div className="brreg-item-meta">{r.address}{r.postalCode && `, ${r.postalCode}`} {r.city}</div>}
          </button>
        ))}
      </div>}
    </div>
  )
}

// ─── Sponsor Form ───────────────────────────────────────────────────
function SponsorForm({ sponsor, onSave, onCancel }) {
  const [form, setForm] = useState(sponsor || {
    name: '', orgnr: '', contact: '', email: '', phone: '',
    region: 'Namdalen', amount: '', status: 'ny', notes: '', address: '', industry: '',
  })
  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleBrregSelect = (company) => {
    if (company.fromBrreg) {
      const m = (company.municipality || '').toLowerCase()
      let region = 'Namdalen'
      if (['namsos','overhalla','grong','lierne','røyrvik','høylandet','nærøysund','flatanger','osen','leka'].some(n=>m.includes(n))) region = 'Namdalen'
      else if (['trondheim','stjørdal','levanger','steinkjer','verdal','inderøy','malvik','melhus','orkland','oppdal','selbu','meråker','snåsa'].some(n=>m.includes(n))) region = 'Trøndelag (annet)'
      else if (m.includes('oslo')) region = 'Oslo'
      else if (['bergen','voss','stord','sogndal'].some(n=>m.includes(n))) region = 'Vestland'
      setForm(f => ({ ...f, name: company.name, orgnr: company.orgnr || '', address: [company.address, company.postalCode, company.city].filter(Boolean).join(', '), industry: company.industry || '', region }))
    } else { set('name', company.name) }
  }

  return (
    <div className="form-overlay" onClick={onCancel}>
      <div className="form-modal" onClick={e => e.stopPropagation()}>
        <div className="form-header">
          <h3 className="modal-title">{sponsor ? 'Rediger sponsor' : 'Ny sponsor'}</h3>
          <button onClick={onCancel} className="btn-icon">✕</button>
        </div>
        <div className="form-body">
          <div className="form-row">
            <label className="form-label">Bedriftsnavn *{!sponsor && ' — søk i Brønnøysundregistrene'}</label>
            {sponsor ? <input value={form.name} onChange={e => set('name', e.target.value)} />
              : <BrregSearchInput onSelect={handleBrregSelect} initialValue={form.name} />}
          </div>
          {form.orgnr && <div className="chips-row">
            <span className="info-chip">Org.nr: {form.orgnr}</span>
            {form.industry && <span className="info-chip">{form.industry}</span>}
            {form.address && <span className="info-chip">{form.address}</span>}
          </div>}
          <div className="form-grid-2">
            <div className="form-row"><label className="form-label">Kontaktperson</label>
              <input value={form.contact} onChange={e => set('contact', e.target.value)} placeholder="Ola Nordmann" /></div>
            <div className="form-row"><label className="form-label">Region</label>
              <select value={form.region} onChange={e => set('region', e.target.value)}>
                {REGIONS.map(r => <option key={r}>{r}</option>)}</select></div>
          </div>
          <div className="form-grid-2">
            <div className="form-row"><label className="form-label">E-post</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="post@bedrift.no" /></div>
            <div className="form-row"><label className="form-label">Telefon</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="900 00 000" /></div>
          </div>
          <div className="form-grid-2">
            <div className="form-row"><label className="form-label">Beløp (kr)</label>
              <input type="number" value={form.amount} onChange={e => set('amount', e.target.value)} placeholder="F.eks. 5000" />
              {parseInt(form.amount) >= SHOUTOUT_THRESHOLD && <div className="shoutout-hint">📸 Denne sponsoren får shoutout på Instagram!</div>}
            </div>
            <div className="form-row"><label className="form-label">Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value)}>
                {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
          </div>
          <div className="form-row"><label className="form-label">Notater</label>
            <textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={3}
              placeholder="Internt notat, f.eks. 'Kjenner daglig leder gjennom svømmeklubben'" /></div>
        </div>
        <div className="form-footer">
          <button onClick={onCancel} className="btn-secondary">Avbryt</button>
          <button onClick={() => form.name.trim() && onSave(form)} className="btn-primary" disabled={!form.name.trim()}>
            {sponsor ? 'Lagre endringer' : 'Legg til'}</button>
        </div>
      </div>
    </div>
  )
}

// ─── Email Modal ────────────────────────────────────────────────────
function EmailModal({ sponsor, onClose, onMarkContacted }) {
  const [amount, setAmount] = useState(sponsor.amount || '')
  const [customNote, setCustomNote] = useState('')
  const [copied, setCopied] = useState(false)
  const email = generateEmail(sponsor, amount, customNote)

  const handleCopy = () => {
    navigator.clipboard.writeText(email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })
    if (sponsor.status === 'ny') onMarkContacted(sponsor.id, 'kontaktet')
  }
  const handleMailto = () => {
    window.open(`mailto:${sponsor.email || ''}?subject=${encodeURIComponent('Sponsormulighet – Norge på langs for Mental Helse 🚴')}&body=${encodeURIComponent(email)}`)
    if (sponsor.status === 'ny') onMarkContacted(sponsor.id, 'kontaktet')
  }

  return (
    <div className="form-overlay" onClick={onClose}>
      <div className="form-modal email-modal" onClick={e => e.stopPropagation()}>
        <div className="form-header">
          <div>
            <h3 className="modal-title">E-post til {sponsor.name}</h3>
            <p className="modal-subtitle">Tilpass melding, kopier eller send direkte</p>
          </div>
          <button onClick={onClose} className="btn-icon">✕</button>
        </div>
        <div className="form-body">
          <div className="form-row">
            <label className="form-label">Foreslått beløp (valgfritt — påvirker e-posttekst)</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="F.eks. 5000" style={{ maxWidth: 180 }} />
              {parseInt(amount) >= SHOUTOUT_THRESHOLD && <span className="shoutout-hint" style={{ margin: 0 }}>📸 Inkluderer shoutout</span>}
            </div>
          </div>
          <div className="form-row"><label className="form-label">Personlig tillegg (valgfritt)</label>
            <textarea value={customNote} onChange={e => setCustomNote(e.target.value)} rows={2} placeholder="F.eks. 'Vi var innom butikken deres forrige uke...'" /></div>
          <div className="email-photo-note">
            <div className="photo-indicator">
              <span style={{ fontSize: 18 }}>📎</span>
              <div><div style={{ fontWeight: 600, fontSize: 13 }}>Husk å legge ved bilde!</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Far & sønn — Kristoffer & Jonathan</div></div>
            </div>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="instagram-link">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><circle cx="12" cy="12" r="5"/><circle cx="17.5" cy="6.5" r="1.5"/>
              </svg>@jonathan_sykler</a>
          </div>
          <div className="form-row"><label className="form-label">Generert e-post</label><pre className="email-preview">{email}</pre></div>
        </div>
        <div className="form-footer">
          <button onClick={onClose} className="btn-secondary">Lukk</button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleCopy} className="btn-secondary">{copied ? '✓ Kopiert!' : 'Kopier tekst'}</button>
            <button onClick={handleMailto} className="btn-primary">Åpne i e-postklient</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Sponsor Card ───────────────────────────────────────────────────
function SponsorCard({ sponsor, onEdit, onEmail, onStatusChange, onDelete, users }) {
  const [showMenu, setShowMenu] = useState(false)
  const addedBy = users.find(u => u.id === sponsor.added_by)
  return (
    <div className="sponsor-card">
      <div className="card-top">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="card-title-row">
            <h4 className="card-name">{sponsor.name}</h4>
            <AmountBadge amount={sponsor.amount} />
          </div>
          {sponsor.contact && <p className="card-detail">{sponsor.contact}</p>}
          <p className="card-detail faint">
            {sponsor.region}{sponsor.orgnr && <> · Org.nr: {sponsor.orgnr}</>}{sponsor.email && <> · {sponsor.email}</>}
          </p>
          {sponsor.industry && <p className="card-detail faint small">{sponsor.industry}</p>}
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
          <StatusBadge status={sponsor.status} onChange={val => onStatusChange(sponsor.id, val)} />
          <div style={{ position: 'relative' }}>
            <button className="btn-icon btn-icon-sm" onClick={() => setShowMenu(!showMenu)}>⋯</button>
            {showMenu && <>
              <div className="menu-backdrop" onClick={() => setShowMenu(false)} />
              <div className="dropdown-menu">
                <button onClick={() => { onEdit(sponsor); setShowMenu(false) }}>Rediger</button>
                <button onClick={() => { onEmail(sponsor); setShowMenu(false) }}>Generer e-post</button>
                <button className="danger" onClick={() => { onDelete(sponsor.id); setShowMenu(false) }}>Slett</button>
              </div>
            </>}
          </div>
        </div>
      </div>
      {sponsor.notes && <p className="card-notes">{sponsor.notes}</p>}
      <div className="card-actions">
        <button className="btn-action" onClick={() => onEmail(sponsor)}>✉ Generer e-post</button>
        <button className="btn-action" onClick={() => onEdit(sponsor)}>Rediger</button>
        {addedBy && <span className="card-added-by"><UserAvatar user={addedBy} size={16} /> {addedBy.name}</span>}
      </div>
    </div>
  )
}

// ─── Stats Bar ──────────────────────────────────────────────────────
function StatsBar({ sponsors }) {
  const total = sponsors.length
  const contacted = sponsors.filter(s => s.status !== 'ny').length
  const confirmed = sponsors.filter(s => s.status === 'ja').length
  const confirmedAmt = sponsors.filter(s => s.status === 'ja').reduce((sum, s) => sum + (parseInt(s.amount) || 0), 0)
  const awaiting = sponsors.filter(s => s.status === 'venter' || s.status === 'kontaktet').length
  return (
    <div className="stats-bar">
      <div className="stat"><span className="stat-num">{total}</span><span className="stat-label">Totalt</span></div>
      <div className="stat-divider" />
      <div className="stat"><span className="stat-num">{contacted}</span><span className="stat-label">Kontaktet</span></div>
      <div className="stat-divider" />
      <div className="stat"><span className="stat-num green">{confirmed}</span><span className="stat-label">Bekreftet</span></div>
      <div className="stat-divider" />
      <div className="stat"><span className="stat-num green">kr {confirmedAmt.toLocaleString('nb-NO')}</span><span className="stat-label">Innsamlet</span></div>
      <div className="stat-divider" />
      <div className="stat"><span className="stat-num yellow">{awaiting}</span><span className="stat-label">Venter</span></div>
    </div>
  )
}

// ─── Activity Feed ──────────────────────────────────────────────────
function ActivityFeed({ log, users, onClose }) {
  return (
    <div className="form-overlay" onClick={onClose}>
      <div className="form-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <div className="form-header">
          <h3 className="modal-title">Aktivitetslogg</h3>
          <button onClick={onClose} className="btn-icon">✕</button>
        </div>
        <div className="form-body" style={{ maxHeight: 400, overflowY: 'auto' }}>
          {(!log || log.length === 0) ? (
            <p style={{ color: 'var(--text-faint)', textAlign: 'center', padding: 20 }}>Ingen aktivitet ennå</p>
          ) : log.map(entry => {
            const u = users.find(u => u.id === entry.user_id) || { name: 'Ukjent', color: '#999' }
            const time = new Date(entry.created_at).toLocaleString('nb-NO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
            return (
              <div key={entry.id} className="activity-entry">
                <UserAvatar user={u} size={28} />
                <div style={{ flex: 1 }}>
                  <div className="activity-text"><strong>{u.name}</strong> {entry.action}</div>
                  <div className="activity-time">{time}</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Main App ───────────────────────────────────────────────────────
export default function App() {
  const db = useDatabase()
  const [currentUser, setCurrentUser] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editingSponsor, setEditingSponsor] = useState(null)
  const [emailSponsor, setEmailSponsor] = useState(null)
  const [showActivity, setShowActivity] = useState(false)
  const [filterStatus, setFilterStatus] = useState('alle')
  const [filterRegion, setFilterRegion] = useState('alle')
  const [search, setSearch] = useState('')

  // Persist login in sessionStorage
  useEffect(() => {
    const saved = sessionStorage.getItem('npl-user')
    if (saved) {
      try { setCurrentUser(JSON.parse(saved)) } catch {}
    }
  }, [])

  const handleLogin = (user) => {
    setCurrentUser(user)
    sessionStorage.setItem('npl-user', JSON.stringify(user))
  }

  const handleCreateUser = async (name) => {
    const color = USER_COLORS[db.users.length % USER_COLORS.length]
    const user = await db.createUser(name, color)
    if (user) handleLogin(user)
  }

  const handleLogout = () => {
    setCurrentUser(null)
    sessionStorage.removeItem('npl-user')
  }

  const handleAddSponsor = async (form) => {
    await db.addSponsor(form, currentUser.id)
    setShowForm(false)
  }

  const handleUpdateSponsor = async (form) => {
    await db.updateSponsor(editingSponsor.id, form, currentUser.id)
    setEditingSponsor(null)
  }

  const handleUpdateStatus = async (id, status) => {
    await db.updateStatus(id, status, currentUser.id)
  }

  const handleDeleteSponsor = async (id) => {
    await db.deleteSponsor(id, currentUser.id)
  }

  const filtered = db.sponsors.filter(s => {
    if (filterStatus !== 'alle' && s.status !== filterStatus) return false
    if (filterRegion !== 'alle' && s.region !== filterRegion) return false
    if (search) {
      const q = search.toLowerCase()
      return s.name.toLowerCase().includes(q) || (s.contact||'').toLowerCase().includes(q) || (s.notes||'').toLowerCase().includes(q) || (s.orgnr||'').includes(q)
    }
    return true
  })
  const usedRegions = [...new Set(db.sponsors.map(s => s.region))]

  if (!currentUser) {
    return db.loading
      ? <div className="login-container"><div className="spinner" /></div>
      : <LoginScreen users={db.users} onLogin={handleLogin} onCreateUser={handleCreateUser} />
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-toolbar">
          <div className="header-user">
            <UserAvatar user={currentUser} size={30} />
            <span>{currentUser.name}</span>
            <div className="realtime-dot" title="Sanntidssynkronisering aktiv" />
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => setShowActivity(true)} className="btn-icon" title="Aktivitet">📋</button>
            <button onClick={handleLogout} className="btn-icon" title="Logg ut">🚪</button>
          </div>
        </div>
        <div className="header-emoji">🚴‍♂️</div>
        <h1 className="header-title">Norge på langs</h1>
        <p className="header-subtitle">Far & sønn · Lindesnes → Nordkapp · Alt til <strong>Mental Helse</strong></p>
        <div><a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="header-ig">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><circle cx="12" cy="12" r="5"/><circle cx="17.5" cy="6.5" r="1.5"/>
          </svg>@jonathan_sykler</a></div>
      </header>

      {!db.loading && db.sponsors.length > 0 && <StatsBar sponsors={db.sponsors} />}

      {!db.loading && db.sponsors.length > 0 && <>
        <div className="sponsor-info-bar">
          <span>📸</span>
          <span>Sponsorer som gir <strong>kr 3 000</strong> eller mer får en egen shoutout på Instagram</span>
        </div>
        <div className="toolbar">
          <input type="text" placeholder="Søk bedrift, kontakt, notat..." value={search} onChange={e => setSearch(e.target.value)} />
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="alle">Alle statuser</option>
            {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.icon} {o.label}</option>)}
          </select>
          {usedRegions.length > 1 && <select value={filterRegion} onChange={e => setFilterRegion(e.target.value)}>
            <option value="alle">Alle regioner</option>
            {usedRegions.map(r => <option key={r}>{r}</option>)}
          </select>}
          <button onClick={() => setShowForm(true)} className="btn-primary">+ Ny sponsor</button>
        </div>
        {filtered.length === 0 ? <p className="empty-filter">Ingen sponsorer matcher filteret</p>
          : filtered.map(s => <SponsorCard key={s.id} sponsor={s} users={db.users} onEdit={sp => setEditingSponsor(sp)} onEmail={sp => setEmailSponsor(sp)} onStatusChange={handleUpdateStatus} onDelete={handleDeleteSponsor} />)}
      </>}

      {!db.loading && db.sponsors.length === 0 && <div className="empty-state">
        <div style={{ fontSize: 56, marginBottom: 16 }}>🚴‍♂️</div>
        <h2 className="empty-title">Klar for å finne sponsorer?</h2>
        <p className="empty-text">Søk opp bedrifter direkte fra Brønnøysundregistrene, generer skreddersydde e-poster, og hold oversikt over prosessen.</p>
        <button onClick={() => setShowForm(true)} className="btn-primary">Legg til første sponsor</button>
      </div>}

      {showForm && <SponsorForm onSave={handleAddSponsor} onCancel={() => setShowForm(false)} />}
      {editingSponsor && <SponsorForm sponsor={editingSponsor} onSave={handleUpdateSponsor} onCancel={() => setEditingSponsor(null)} />}
      {emailSponsor && <EmailModal sponsor={emailSponsor} onClose={() => setEmailSponsor(null)} onMarkContacted={handleUpdateStatus} />}
      {showActivity && <ActivityFeed log={db.activityLog} users={db.users} onClose={() => setShowActivity(false)} />}
    </div>
  )
}
