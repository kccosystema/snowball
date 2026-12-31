// Two cards side by side under Home's week card (lib/weekday.ts has the rules), both read from
// what usually happens on this day of the week:
//   left   the three exercises the person does most on this weekday
//   right  who is expected at the gym today: for now the trainer's clients who usually have a
//          session on this weekday (friends join them once there are accounts)
//
// English only for now, like the rest of trainer mode.
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useClients } from '../store/useClients.js'
import { WEEKDAYS, expectedOn, topExercisesOn, weekdayOf } from '../lib/weekday.ts'
import { EXIDX, exOr } from '../lib/exercises.ts'
import { exerciseNameText, todayISO } from '../lib/format.ts'
import { exerciseDetailSheet } from '../sheets.jsx'
import Icon from './Icon.jsx'
import '../today-cards.css'

export default function TodayCards() {
  const nav = useNavigate()
  const workouts = useStore(s => s.S.workouts)
  const clients = useClients(s => s.clients)
  const today = todayISO()
  const day = WEEKDAYS[weekdayOf(today)]
  const top = topExercisesOn(workouts, weekdayOf(today))
  const expected = expectedOn(clients, today)

  return <div className="today-cards">
    <div className="card today-card">
      <div className="today-h"><Icon name="dumbbell" /><span>Your {day}s</span></div>
      <div className="today-sub">Top exercises</div>
      {top.length ? <ol className="today-list">
        {top.map((x, i) => {
          const ex = EXIDX[x.id] || exOr(x.id)
          return <li key={x.id}><button type="button" onClick={() => exerciseDetailSheet(ex)}>
            <i>{i + 1}</i><span className="today-n">{exerciseNameText(ex)}</span><span className="today-m">{x.days === 1 ? '1 time' : x.days + ' times'}</span>
          </button></li>
        })}
      </ol> : <div className="today-empty">No {day} workouts yet. Train today and this fills in.</div>}
    </div>
    <div className="card today-card">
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
  </div>
}
