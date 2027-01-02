// One card under Home's week card with two sides and a bar between them (lib/weekday.ts has the
// rules). Both sides are read from what usually happens on this day of the week:
//   left   the three exercises the person does most on this weekday
//   right  who is expected at the gym today: for now the trainer's clients who usually have a
//          session on this weekday (friends join them once there are accounts)
// Each side is laid out over the whole card and the bar decides how much of it shows, like a
// before-and-after picture: at rest each shows its names, and dragging the bar uncovers the
// numbers behind them.
//
// English only for now, like the rest of trainer mode.
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useClients } from '../store/useClients.js'
import { WEEKDAYS, expectedOn, topExercisesOn, weekdayOf } from '../lib/weekday.ts'
import { EXIDX, exOr } from '../lib/exercises.ts'
import { exerciseNameText, todayISO } from '../lib/format.ts'
import { exerciseDetailSheet } from '../sheets.jsx'
import Icon from './Icon.jsx'
import '../today-cards.css'

const MIN = 7, MAX = 93
/** Where the bar comes to rest: let go near an edge and it goes all the way, near the middle and it centres. */
export const rest = p => p < 28 ? MIN : p > 72 ? MAX : Math.abs(p - 50) < 8 ? 50 : p

export default function TodayCards() {
  const nav = useNavigate()
  const workouts = useStore(s => s.S.workouts)
  const clients = useClients(s => s.clients)
  const [p, setP] = useState(50)
  const [drag, setDrag] = useState(false)
  const card = useRef(null)
  const today = todayISO()
  const day = WEEKDAYS[weekdayOf(today)]
  const top = topExercisesOn(workouts, weekdayOf(today))
  const expected = expectedOn(clients, today)

  const at = e => {
    const r = card.current.getBoundingClientRect()
    return Math.min(MAX, Math.max(MIN, (e.clientX - r.left) / r.width * 100))
  }
  const down = e => { e.currentTarget.setPointerCapture?.(e.pointerId); setDrag(true); setP(at(e)) }
  const move = e => { if (drag) setP(at(e)) }
  const up = () => { if (drag) { setDrag(false); setP(rest) } }
  const key = e => {
    const to = { ArrowLeft: p <= 50 ? MIN : 50, ArrowRight: p >= 50 ? MAX : 50, Home: MIN, End: MAX }[e.key]
    if (to == null) return
    e.preventDefault(); setP(to)
  }

  return <div className={'card today-split' + (drag ? ' drag' : '')} ref={card} style={{ '--p': p + '%' }}>
    <div className="today-pane today-a">
      <div className="today-h"><Icon name="dumbbell" /><span>Your {day}s</span></div>
      <div className="today-sub">Top exercises</div>
      {top.length ? <ol className="today-list">
        {top.map((x, i) => {
          const ex = EXIDX[x.id] || exOr(x.id)
          return <li key={x.id}><button type="button" onClick={() => exerciseDetailSheet(ex)}>
            <i>{i + 1}</i><span className="today-n">{exerciseNameText(ex)}</span><span className="today-m">{x.days === 1 ? '1 ' + day : x.days + ' ' + day + 's'}</span>
          </button></li>
        })}
      </ol> : <div className="today-empty">No {day} workouts yet. Train today and this fills in.</div>}
    </div>
    <div className="today-pane today-b">
      <div className="today-h"><Icon name="person" /><span>At the gym today</span></div>
      <div className="today-sub">{day} regulars</div>
      {expected.length ? <ul className="today-list">
        {expected.map(x => <li key={x.id}><button type="button" onClick={() => nav('/clients/' + x.id)}>
          <i className={x.here ? 'here' : ''}>{x.here ? <Icon name="check" /> : x.name.trim().charAt(0).toUpperCase()}</i>
          <span className="today-n">{x.name}</span>
          <span className="today-m">{x.here ? 'Checked in' : x.days === 1 ? '1 ' + day + ' lately' : x.days + ' ' + day + 's lately'}</span>
        </button></li>)}
      </ul> : <div className="today-empty">{clients.length ? 'Nobody usually trains on a ' + day + '.' : <>No clients yet. <button type="button" className="today-link" onClick={() => nav('/clients')}>Add one</button></>}</div>}
    </div>
    <div className="today-bar" role="slider" tabIndex={0} aria-label="Show more of your exercises or of who is at the gym" aria-orientation="horizontal"
      aria-valuemin={MIN} aria-valuemax={MAX} aria-valuenow={Math.round(p)}
      aria-valuetext={p > 60 ? 'Mostly your exercises' : p < 40 ? 'Mostly who is at the gym' : 'Half and half'}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
      <span className="today-knob"><Icon name="chevronLeft" /><Icon name="chevronRight" /></span>
    </div>
  </div>
}
