import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabase'

export function useDatabase() {
  const [sponsors, setSponsors] = useState([])
  const [users, setUsers] = useState([])
  const [activityLog, setActivityLog] = useState([])
  const [loading, setLoading] = useState(true)

  // ─── Load all data ──────────────────────────────────────────────
  const loadAll = useCallback(async () => {
    const [sRes, uRes, aRes] = await Promise.all([
      supabase.from('sponsors').select('*').order('created_at', { ascending: false }),
      supabase.from('users').select('*').order('created_at', { ascending: true }),
      supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(50),
    ])
    if (sRes.data) setSponsors(sRes.data)
    if (uRes.data) setUsers(uRes.data)
    if (aRes.data) setActivityLog(aRes.data)
    setLoading(false)
  }, [])

  // ─── Realtime subscriptions ─────────────────────────────────────
  useEffect(() => {
    loadAll()

    const channel = supabase.channel('npl-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sponsors' }, () => {
        supabase.from('sponsors').select('*').order('created_at', { ascending: false }).then(r => r.data && setSponsors(r.data))
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
        supabase.from('users').select('*').order('created_at', { ascending: true }).then(r => r.data && setUsers(r.data))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_log' }, () => {
        supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(50).then(r => r.data && setActivityLog(r.data))
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [loadAll])

  // ─── User operations ────────────────────────────────────────────
  const createUser = async (name, color) => {
    const { data, error } = await supabase.from('users').insert({ name, color }).select().single()
    if (error) { console.error(error); return null }
    await logActivity(data.id, 'opprettet sin bruker')
    return data
  }

  // ─── Activity logging ───────────────────────────────────────────
  const logActivity = async (userId, action) => {
    await supabase.from('activity_log').insert({ user_id: userId, action })
  }

  // ─── Sponsor operations ─────────────────────────────────────────
  const addSponsor = async (sponsor, userId) => {
    const { data, error } = await supabase.from('sponsors').insert({ ...sponsor, added_by: userId }).select().single()
    if (error) { console.error(error); return null }
    await logActivity(userId, `la til ${sponsor.name}`)
    return data
  }

  const updateSponsor = async (id, updates, userId) => {
    const { error } = await supabase.from('sponsors').update(updates).eq('id', id)
    if (error) { console.error(error); return }
    await logActivity(userId, `oppdaterte ${updates.name || 'sponsor'}`)
  }

  const updateStatus = async (id, status, userId) => {
    const sponsor = sponsors.find(s => s.id === id)
    const { error } = await supabase.from('sponsors').update({ status }).eq('id', id)
    if (error) { console.error(error); return }
    const statusLabels = { ny:'Ny', kontaktet:'Kontaktet', venter:'Venter svar', ja:'Ja!', nei:'Avslått', kanskje:'Kanskje' }
    await logActivity(userId, `endret ${sponsor?.name || 'sponsor'} til "${statusLabels[status] || status}"`)
  }

  const deleteSponsor = async (id, userId) => {
    const sponsor = sponsors.find(s => s.id === id)
    const { error } = await supabase.from('sponsors').delete().eq('id', id)
    if (error) { console.error(error); return }
    await logActivity(userId, `slettet ${sponsor?.name || 'sponsor'}`)
  }

  return {
    sponsors, users, activityLog, loading,
    createUser, addSponsor, updateSponsor, updateStatus, deleteSponsor, refresh: loadAll,
  }
}
