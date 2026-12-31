// Trainer mode (lib/clients.ts, store/useClients.js): the trainer's clients beside their own
// training.
//
//   /clients               everyone, grouped by club
//   /clients/:id           one client: today's session, progress, outfits, past sessions
//   /clients/:id/workout   entering that client's workout (?d=<day> for a past one)
//
// A session has two actions, the client's self-assessment and the workout, plus the outfit worn.
// There are no accounts yet, so everything here is the one trainer's, in this browser.
//
// The wording is English only for now: these screens are new to this fork and not in the locale
// packs yet.
import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { useClients } from '../store/useClients.js'
import {
  AREAS, GOALS, cleanScores, clubsOf, compare, fromKg, goalLabel, outfits, overall, sameOutfitBefore,
  sessionOn, sortedSessions, toKg, volumeKg, doneSets, scoreHistory, scoreTrend,
} from '../lib/clients.ts'
import { fmtDate, fmtNum, todayISO } from '../lib/format.ts'
import { exerciseNameText } from '../lib/format.ts'
import Icon from '../components/Icon.jsx'
import EmptyState from '../components/EmptyState.jsx'
import LineChart from '../components/LineChart.jsx'
import DateField from '../components/DateField.jsx'
import { Button, NumberField, Row, Section, SelectRow, Slider, TextField } from '../components/ui.jsx'
import { confirmSheet, exercisePicker, menuSheet } from '../sheets.jsx'
import '../clients.css'

const toast = message => useUI.getState().toast(message)
const store = () => useClients.getState()
const signed = (n, unit = '') => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtNum(Math.abs(n)) + (unit ? ' ' + unit : '')
const at = d => new Date(d + 'T12:00:00').getTime()

/* ============================ the profile ============================ */

function ClientForm({ id, close, onSaved }) {
  const unit = useStore(s => s.S.unit) || 'kg'
  const clients = useClients(s => s.clients)
  const had = id ? clients.find(c => c.id === id) : null
  const [name, setName] = useState(had?.name || '')
  const [club, setClub] = useState(had?.club || '')
  const [age, setAge] = useState(had?.age ?? null)
  const [weight, setWeight] = useState(fromKg(had?.startWeightKg, unit))
  const [goal, setGoal] = useState(had?.goal || 'fitness')
  const clubs = clubsOf(clients).filter(c => c !== club.trim())

  const save = () => {
    const profile = { name: name.trim(), club: club.trim(), age: age || null, startWeightKg: toKg(weight, unit), goal }
    if (had) store().updateClient(had.id, profile)
    const savedId = had ? had.id : store().addClient(profile)
    close()
    toast(had ? 'Client updated' : 'Client added')
    onSaved && onSaved(savedId)
  }

  return <>
    <h3>{had ? 'Edit client' : 'New client'}</h3>
    <label className="cl-field">
      <span>Club</span>
      <TextField value={club} maxLength={60} placeholder="Where you train them" onChange={e => setClub(e.target.value)} />
    </label>
    {clubs.length > 0 && <div className="cl-chips">
      {clubs.slice(0, 6).map(c => <button key={c} type="button" className="chip" onClick={() => setClub(c)}>{c}</button>)}
    </div>}
    <label className="cl-field">
      <span>Client name</span>
      <TextField value={name} maxLength={60} placeholder="Name" onChange={e => setName(e.target.value)} />
    </label>
    <div className="measure-form">
      <label className="measure-field">
        <span>Age</span>
        <span className="measure-input"><NumberField nullable decimal={false} value={age} onChange={setAge} /><i>years</i></span>
      </label>
      <label className="measure-field">
        <span>Weight at first session</span>
        <span className="measure-input"><NumberField nullable value={weight} onChange={setWeight} /><i>{unit}</i></span>
      </label>
    </div>
    <div style={{ height: 12 }} />
    <div className="sect-b">
      <SelectRow title="Gym goal" value={goal} options={GOALS.map(g => ({ value: g.value, label: g.label }))} onChange={setGoal} />
    </div>
    <div style={{ height: 14 }} />
    <Button variant="primary" onClick={save} disabled={!name.trim()}>Save</Button>
    <div style={{ height: 8 }} />
    <Button variant="ghost" className="dim" onClick={close}>Cancel</Button>
  </>
}
const clientSheet = (id = null, onSaved) => useUI.getState().openSheet(close => <ClientForm id={id} close={close} onSaved={onSaved} />)

/* ============================ the self-assessment ============================ */

function Assessment({ id, d, close }) {
  const unit = useStore(s => s.S.unit) || 'kg'
  const client = useClients(s => s.clients.find(c => c.id === id))
  const session = client ? sessionOn(client, d) : null
  // A new assessment starts where the last one stood, so the client moves what changed.
  const previous = client ? [...sortedSessions(client)].reverse().find(s => s.scores && s.d <= d)?.scores : null
  // The assessment this one is measured against: the last one before this day.
  const before = client ? [...sortedSessions(client)].reverse().find(s => s.scores && s.d < d)?.scores : null
  const [scores, setScores] = useState(() => cleanScores(session?.scores || previous))
  const [weight, setWeight] = useState(fromKg(session?.weightKg, unit))
  if (!client) return null

  const save = () => {
    store().saveSession(id, d, { scores: cleanScores(scores), weightKg: toKg(weight, unit) })
    close()
    toast('Self-assessment saved')
  }

  return <>
    <h3>Self-assessment</h3>
    <div className="muted small" style={{ marginBottom: 14 }}>
      {client.name} scores how they feel about each area today, from 0 (not happy at all) to 100 (beach ready). Hand them the phone.
    </div>
    <div className="cl-hero">
      <div className="cl-hero-n">{overall(scores)}</div>
      <div className="cl-hero-s"><b>Overall score</b>
        <span>{before ? <><Move n={overall(scores) - overall(before)} /> since last time ({overall(before)})</> : 'The average of the six ratings'}</span></div>
    </div>
    {AREAS.map(a => <div className="cl-score" key={a.key}>
      <div className="cl-score-h"><span>{a.label}</span><b>{scores[a.key]}</b></div>
      <Slider value={scores[a.key]} min={0} max={100} step={1} ariaLabel={a.label}
        onChange={v => setScores(s => ({ ...s, [a.key]: Math.round(v) }))} />
    </div>)}
    <label className="cl-field">
      <span>Weight today (optional)</span>
      <span className="measure-input"><NumberField nullable value={weight} onChange={setWeight} /><i>{unit}</i></span>
    </label>
    <div style={{ height: 14 }} />
    <Button variant="primary" onClick={save}>Save</Button>
    <div style={{ height: 8 }} />
    <Button variant="ghost" className="dim" onClick={close}>Cancel</Button>
  </>
}
const assessmentSheet = (id, d = todayISO()) => useUI.getState().openSheet(close => <Assessment id={id} d={d} close={close} />)

/* ============================ the list ============================ */

export default function Clients() {
  const nav = useNavigate()
  const clients = useClients(s => s.clients)
  const draft = useClients(s => s.draft)
  const groups = useMemo(() => {
    const by = new Map()
    for (const c of [...clients].sort((a, b) => a.name.localeCompare(b.name))) {
      const k = c.club || 'No club'
      by.set(k, [...(by.get(k) || []), c])
    }
    return [...by.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [clients])
  const add = () => clientSheet(null, id => nav('/clients/' + id))

  return <div className="narrow clients">
    <div className="hdr">
      <button className="iconbtn" data-back="/home" onClick={() => nav('/home')} aria-label="Home"><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginInlineStart: 12 }}><h1>Clients</h1><div className="sub">Trainer mode</div></div>
      {clients.length > 0 && <button className="iconbtn" onClick={add} aria-label="New client"><Icon name="plus" /></button>}
    </div>
    {!clients.length && <EmptyState icon="person" title="No clients yet"
      text="Add each person you train. You will log their self-assessment, outfit and workout every session.">
      <Button variant="primary" icon="plus" onClick={add}>New client</Button>
    </EmptyState>}
    {groups.map(([club, list]) => <Section key={club} title={club}>
      {list.map(c => {
        const all = sortedSessions(c)
        const last = all[all.length - 1]
        const live = draft?.clientId === c.id
        const trend = scoreTrend(c)
        return <Row key={c.id} icon="person" iconTint="var(--acc)" title={c.name} accessory="chevron"
          subtitle={[goalLabel(c.goal), all.length ? (all.length === 1 ? '1 session' : all.length + ' sessions') : 'No sessions yet', last && 'last ' + fmtDate(last.d)].filter(Boolean).join(' · ')}
          value={live ? 'In session' : trend ? <span className="cl-row-score"><b>{trend.now}</b><Move n={trend.delta} /></span> : undefined}
          onClick={() => nav('/clients/' + c.id)} />
      })}
    </Section>)}
  </div>
}

/* ============================ one client ============================ */

function Stat({ label, value, sub }) {
  return <div className="cl-stat"><div className="cl-stat-l">{label}</div><div className="cl-stat-v">{value}</div>{sub && <div className="cl-stat-s">{sub}</div>}</div>
}

/** An overall score's move as an arrow and a number: green up, red down. */
function Move({ n, suffix = '' }) {
  if (n == null) return null
  return <span className={'cl-move ' + (n > 0 ? 'up' : n < 0 ? 'down' : 'flat')}>
    <Icon name={n > 0 ? 'arrowUp' : n < 0 ? 'arrowDown' : 'minus'} />{fmtNum(Math.abs(n))}{suffix}
  </span>
}

/** The six ratings of one assessment, each with its move since `deltas` was measured from. */
function Ratings({ scores, deltas, from }) {
  return <div className="cl-areas">
    {AREAS.map(a => <div className="cl-area" key={a.key}>
      <span className="cl-area-l">{a.label}</span>
      <span className="cl-bar" aria-hidden="true">
        <i style={{ width: scores[a.key] + '%' }} />
        {from && <u style={{ insetInlineStart: from[a.key] + '%' }} />}
      </span>
      <b>{scores[a.key]}</b>
      <em className={deltas ? (deltas[a.key] > 0 ? 'up' : deltas[a.key] < 0 ? 'down' : '') : ''}>{deltas ? signed(deltas[a.key]) : ''}</em>
    </div>)}
  </div>
}

/** One assessment in full: its overall score and the ratings behind it, against the one before. */
function AssessmentDetail({ client, d, close }) {
  const point = scoreHistory(client).find(x => x.d === d)
  if (!point) return null
  return <>
    <h3>Self-assessment</h3>
    <div className="muted small" style={{ marginBottom: 12 }}>{client.name} · {fmtDate(d, true, true)}</div>
    <div className="cl-hero">
      <div className="cl-hero-n">{point.score}</div>
      <div className="cl-hero-s"><b>Overall score</b>
        <span>{point.delta == null ? 'First assessment' : <><Move n={point.delta} /> since the one before</>}</span></div>
    </div>
    <Ratings scores={point.scores} deltas={point.areaDelta} />
    <div style={{ height: 14 }} />
    <Button onClick={() => { close(); assessmentSheet(client.id, d) }}>Change ratings</Button>
    <div style={{ height: 8 }} />
    <Button variant="ghost" className="dim" onClick={close}>Close</Button>
  </>
}
const assessmentDetailSheet = (client, d) => useUI.getState().openSheet(close => <AssessmentDetail client={client} d={d} close={close} />)

/**
 * The overall score: one number for how the client rates themselves, which way it moved since
 * last time, and its line over the sessions. The ratings behind it open underneath.
 */
function ScoreCard({ client }) {
  const [open, setOpen] = useState(false)
  const trend = scoreTrend(client)
  if (!trend) return null
  const history = scoreHistory(client)
  const last = history[history.length - 1]
  const first = history[0]
  const pts = history.map(x => ({ t: at(x.d), y: x.score, d: x.d }))
  const sinceStart = history.length > 1 ? Object.fromEntries(AREAS.map(a => [a.key, last.scores[a.key] - first.scores[a.key]])) : null
  return <div className="card">
    <div className="cl-hero">
      <div className={'cl-hero-n ' + trend.direction}>{trend.now}</div>
      <div className="cl-hero-s"><b>Overall score</b>
        <span>{trend.delta == null ? 'First assessment, ' + fmtDate(trend.d, true) : <><Move n={trend.delta} /> since last time</>}</span>
        {trend.sinceStart != null && <span><Move n={trend.sinceStart} /> since the start · best {trend.best}</span>}
      </div>
    </div>
    {pts.length > 1 && <LineChart points={pts} h={120} ariaLabel={'Overall score over time'} />}
    <button type="button" className="cl-more" aria-expanded={open} onClick={() => setOpen(o => !o)}>
      <span>{open ? 'Hide the ratings' : 'See the ratings behind it'}</span><Icon name={open ? 'chevronUp' : 'chevronDown'} />
    </button>
    {open && <>
      <Ratings scores={last.scores} deltas={sinceStart} from={sinceStart ? first.scores : null} />
      {sinceStart && <div className="muted small" style={{ marginTop: 8 }}>Latest ratings. The mark on each bar is where they started.</div>}
    </>}
  </div>
}

function Progress({ client, unit }) {
  const r = compare(client)
  const all = sortedSessions(client)
  const weightPts = [
    ...(client.startWeightKg != null && !all.some(s => s.d === client.created && s.weightKg != null) ? [{ t: at(client.created), y: fromKg(client.startWeightKg, unit), d: client.created }] : []),
    ...all.filter(s => s.weightKg != null).map(s => ({ t: at(s.d), y: fromKg(s.weightKg, unit), d: s.d })),
  ].sort((a, b) => a.t - b.t)
  if (!r.first && weightPts.length < 2) return null
  const nowScores = r.last || r.first

  return <div className="card">
    <div className="card-head"><div className="card-head-t"><div className="card-head-title">How they feel against the numbers</div>
      <div className="card-head-sub">{r.change ? 'First session to latest' : 'One more self-assessment starts the comparison'}</div></div></div>
    <div className="cl-stats">
      <Stat label="Overall score" value={nowScores ? overall(nowScores) : 'none yet'} sub={r.change ? signed(r.change.overall) + ' since start' : nowScores ? 'out of 100' : null} />
      <Stat label="Weight" value={r.weightNow != null ? fmtNum(fromKg(r.weightNow, unit)) + ' ' + unit : 'not set'}
        sub={r.weightChange != null && r.weightStart !== r.weightNow ? signed(fromKg(r.weightChange, unit), unit) : r.weightStart != null ? 'no change yet' : null} />
      <Stat label="Lifted" value={r.volumeChangePct != null ? signed(r.volumeChangePct) + '%' : r.workouts ? fmtNum(fromKg(r.volumeFirst || 0, unit)) + ' ' + unit : 'none yet'}
        sub={r.volumeChangePct != null ? 'volume, first to latest' : r.workouts ? 'first workout' : null} />
    </div>
    {weightPts.length > 1 && <><div className="muted small cl-chart-t">Weight ({unit})</div>
      <LineChart points={weightPts} h={120} unit={unit} color="var(--teal)" ariaLabel={'Weight over time'} /></>}
  </div>
}

function OutfitField({ client, d }) {
  const session = sessionOn(client, d)
  const [text, setText] = useState(session?.outfit || '')
  useEffect(() => { setText(session?.outfit || '') }, [client.id, d])   // eslint-disable-line react-hooks/exhaustive-deps
  const before = sameOutfitBefore(client, d)
  const commit = () => { if ((session?.outfit || '') !== text.trim()) store().saveSession(client.id, d, { outfit: text.trim() }) }
  return <>
    <label className="cl-field">
      <span>Outfit today</span>
      <TextField value={text} maxLength={120} placeholder="Black leggings, grey tank, white trainers" onChange={e => setText(e.target.value)}
        onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} />
    </label>
    {before.length > 0 && <div className="muted small cl-same">Same outfit as {fmtDate(before[0], true, true)}. A good day to compare.</div>}
  </>
}

function workoutLine(w, unit) {
  const sets = doneSets(w).length
  const vol = volumeKg(w)
  return [w.entries.length === 1 ? '1 exercise' : w.entries.length + ' exercises', sets === 1 ? '1 set' : sets + ' sets', vol ? fmtNum(Math.round(fromKg(vol, unit))) + ' ' + unit : null].filter(Boolean).join(' · ')
}

export function ClientPage() {
  const nav = useNavigate()
  const { id } = useParams()
  const unit = useStore(s => s.S.unit) || 'kg'
  const client = useClients(s => s.clients.find(c => c.id === id))
  const draft = useClients(s => s.draft)
  if (!client) return <Navigate to="/clients" replace />
  const today = todayISO()
  const now = sessionOn(client, today)
  const past = [...sortedSessions(client)].reverse()
  const worn = outfits(client)
  const moves = new Map(scoreHistory(client).map(x => [x.d, x.delta]))
  const entering = draft?.clientId === client.id

  const more = () => menuSheet({
    title: client.name,
    items: [
      { icon: 'pencil', label: 'Edit profile', onClick: () => clientSheet(client.id) },
      { icon: 'trash', label: 'Delete client', danger: true, onClick: () => confirmSheet({
        title: 'Delete ' + client.name + '?', message: 'Their profile and every session logged for them go with it. This cannot be undone.',
        confirmText: 'Delete', danger: true, onConfirm: () => { store().removeClient(client.id); nav('/clients', { replace: true }) },
      }) },
    ],
  })
  const sessionMenu = s => menuSheet({
    title: fmtDate(s.d, true, true),
    items: [
      s.scores && { icon: 'chart', label: 'See the ratings', sub: 'Overall score ' + overall(s.scores), onClick: () => assessmentDetailSheet(client, s.d) },
      { icon: 'slider', label: s.scores ? 'Edit self-assessment' : 'Add self-assessment', onClick: () => assessmentSheet(client.id, s.d) },
      { icon: 'dumbbell', label: s.workout ? 'Edit workout' : 'Add workout', onClick: () => nav('/clients/' + client.id + '/workout?d=' + s.d) },
      { icon: 'trash', label: 'Delete this session', danger: true, onClick: () => confirmSheet({
        title: 'Delete this session?', message: 'The self-assessment, outfit and workout of ' + fmtDate(s.d, true, true) + ' are removed.',
        confirmText: 'Delete', danger: true, onConfirm: () => store().removeSession(client.id, s.d),
      }) },
    ].filter(Boolean),
  })

  return <div className="narrow clients">
    <div className="hdr">
      <button className="iconbtn" data-back="/clients" onClick={() => nav('/clients')} aria-label="Clients"><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginInlineStart: 12 }}><h1>{client.name}</h1>
        <div className="sub">{[client.club, client.age && client.age + ' years', goalLabel(client.goal)].filter(Boolean).join(' · ')}</div></div>
      <button className="iconbtn" onClick={more} aria-label="More"><Icon name="more" /></button>
    </div>

    <div className="card">
      <div className="card-head"><div className="card-head-t"><div className="card-head-title">Today’s session</div>
        <div className="card-head-sub">{fmtDate(today, true)}</div></div></div>
      <div className="cl-actions">
        <button type="button" className={'cl-action' + (now?.scores ? ' done' : '')} onClick={() => assessmentSheet(client.id, today)}>
          <Icon name={now?.scores ? 'checkCircle' : 'slider'} />
          <b>Self-assessment</b>
          <span>{now?.scores ? 'Score ' + overall(now.scores) + ' · tap to change' : 'Client scores themselves'}</span>
        </button>
        <button type="button" className={'cl-action' + (now?.workout ? ' done' : '')} onClick={() => nav('/clients/' + client.id + '/workout')}>
          <Icon name={now?.workout ? 'checkCircle' : 'dumbbell'} />
          <b>{entering && draft.d === today ? 'Resume workout' : 'Enter workout'}</b>
          <span>{now?.workout ? workoutLine(now.workout, unit) : entering && draft.d === today ? 'In progress' : 'Log what they did'}</span>
        </button>
      </div>
      <OutfitField client={client} d={today} />
    </div>

    <ScoreCard client={client} />
    <Progress client={client} unit={unit} />

    {worn.length > 0 && <Section title="Outfits" footer="What they trained in, newest first. Useful for looking back at the same outfit months apart.">
      {worn.slice(0, 8).map(o => <Row key={o.d} icon="image" iconTint="var(--pink)" title={o.outfit} subtitle={fmtDate(o.d, true, true)} />)}
    </Section>}

    <Section title="Sessions">
      {!past.length && <div className="empty small">Nothing logged yet. Start with today’s self-assessment.</div>}
      {past.map(s => <Row key={s.d} icon="calendar" iconTint="var(--blue)" title={fmtDate(s.d, true, true)} accessory="chevron"
        value={s.scores ? <span className="cl-row-score"><b>{overall(s.scores)}</b><Move n={moves.get(s.d)} /></span> : undefined}
        subtitle={[s.weightKg != null && fmtNum(fromKg(s.weightKg, unit)) + ' ' + unit, s.workout && workoutLine(s.workout, unit), s.outfit].filter(Boolean).join(' · ') || 'Empty'}
        onClick={() => sessionMenu(s)} />)}
    </Section>
  </div>
}

/* ============================ entering a workout ============================ */

export function ClientWorkout() {
  const nav = useNavigate()
  const { id } = useParams()
  const [params] = useSearchParams()
  const d = /^\d{4}-\d{2}-\d{2}$/.test(params.get('d') || '') ? params.get('d') : todayISO()
  const unit = useStore(s => s.S.unit) || 'kg'
  const client = useClients(s => s.clients.find(c => c.id === id))
  const draft = useClients(s => s.draft)
  useEffect(() => { if (client) store().startDraft(client.id, d) }, [client?.id, d])   // eslint-disable-line react-hooks/exhaustive-deps
  if (!client) return <Navigate to="/clients" replace />
  if (!draft || draft.clientId !== client.id || draft.d !== d) return null
  const back = '/clients/' + client.id
  const edit = fn => store().editDraft(fn)
  const editEntry = (i, fn) => edit(x => ({ ...x, entries: x.entries.map((e, j) => (j === i ? fn(e) : e)) }))

  const addExercise = () => {
    const picker = exercisePicker(ex => {
      picker.close()
      // The first row starts from what this client last did on the exercise, if anything.
      const last = [...sortedSessions(client)].reverse().flatMap(s => s.workout?.entries || []).find(e => e.exId === ex.id)?.sets[0]
      edit(x => ({ ...x, entries: [...x.entries, { exId: ex.id, name: exerciseNameText(ex), sets: [{ w: last?.w ?? null, r: last?.r ?? null }] }] }))
    }, { title: 'Add exercise' })
  }
  const finish = () => {
    if (!store().finishDraft()) { toast('Enter at least one set with reps first'); return }
    toast('Workout saved for ' + client.name)
    nav(back, { replace: true })
  }
  const discard = () => confirmSheet({
    title: 'Discard this workout?', message: 'What you entered so far is thrown away.', confirmText: 'Discard', danger: true,
    onConfirm: () => { store().dropDraft(); nav(back, { replace: true }) },
  })

  return <div className="narrow clients">
    <div className="hdr">
      <button className="iconbtn" data-back={back} onClick={() => nav(back)} aria-label={client.name}><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginInlineStart: 12 }}><h1>Workout</h1><div className="sub">{client.name} · {fmtDate(d, true)}</div></div>
    </div>
    <label className="measure-date cl-date">
      <span>Date</span>
      <DateField value={d} max={todayISO()} label="Date" onChange={v => { edit(x => ({ ...x, d: v })); nav('/clients/' + client.id + '/workout?d=' + v, { replace: true }) }} />
    </label>

    {!draft.entries.length && <EmptyState icon="dumbbell" title="No exercises yet" text="Add each exercise as they do it, then the sets.">
      <Button variant="primary" icon="plus" onClick={addExercise}>Add exercise</Button>
    </EmptyState>}

    {draft.entries.map((e, i) => <div className="card cl-ex" key={i}>
      <div className="card-head">
        <div className="card-head-t"><div className="card-head-title">{e.name}</div></div>
        <button type="button" className="iconbtn" aria-label={'Remove ' + e.name} onClick={() => edit(x => ({ ...x, entries: x.entries.filter((_, j) => j !== i) }))}><Icon name="trash" /></button>
      </div>
      <div className="cl-sets">
        <div className="cl-set cl-set-h"><span>Set</span><span>{unit}</span><span>Reps</span><span /></div>
        {e.sets.map((s, k) => <div className="cl-set" key={k}>
          <span className="cl-set-n">{k + 1}</span>
          <span className="measure-input"><NumberField nullable value={fromKg(s.w, unit)} aria-label={'Set ' + (k + 1) + ' weight'}
            onChange={v => editEntry(i, en => ({ ...en, sets: en.sets.map((y, m) => (m === k ? { ...y, w: toKg(v, unit) } : y)) }))} /></span>
          <span className="measure-input"><NumberField nullable decimal={false} value={s.r} aria-label={'Set ' + (k + 1) + ' reps'}
            onChange={v => editEntry(i, en => ({ ...en, sets: en.sets.map((y, m) => (m === k ? { ...y, r: v } : y)) }))} /></span>
          <button type="button" className="iconbtn" aria-label={'Remove set ' + (k + 1)} disabled={e.sets.length < 2}
            onClick={() => editEntry(i, en => ({ ...en, sets: en.sets.filter((_, m) => m !== k) }))}><Icon name="minus" /></button>
        </div>)}
      </div>
      {/* A new set repeats the one before it: most sets do. */}
      <Button variant="ghost" size="sm" icon="plus" onClick={() => editEntry(i, en => ({ ...en, sets: [...en.sets, { ...en.sets[en.sets.length - 1] }] }))}>Add set</Button>
    </div>)}

    {draft.entries.length > 0 && <>
      <Button icon="plus" onClick={addExercise}>Add exercise</Button>
      <div style={{ height: 12 }} />
      <textarea className="input measure-note" rows={2} maxLength={500} value={draft.note || ''} aria-label="Note"
        placeholder="A note on the session (optional)" onChange={ev => edit(x => ({ ...x, note: ev.target.value }))} />
      <div style={{ height: 14 }} />
      <Button variant="primary" onClick={finish}>Finish workout</Button>
      <div style={{ height: 8 }} />
      <Button variant="ghost" className="dim" onClick={discard}>Discard</Button>
    </>}
  </div>
}
