import { useState } from 'react'
import { Lock, LayoutDashboard, CalendarCheck, BedDouble, Users, Utensils, Trash2, AlertCircle, ChefHat, BarChart3, Printer } from 'lucide-react'

const today = () => new Date().toLocaleDateString('en-CA')
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN')
const inp = 'w-full rounded-lg border border-maroon/25 bg-white px-3 py-2 focus:border-saffron'
const card = 'rounded-xl bg-white p-5 shadow-sm'
const pbtn = 'rounded-lg bg-maroon px-4 py-2 font-semibold text-white hover:bg-maroon-dark'
const BK_STATUS = ['Pending', 'Confirmed', 'Completed', 'Cancelled']
const ROOM_STATUS = ['Available', 'Occupied', 'Maintenance']
const BK_TYPES = ['Room', 'Table', 'Birthday Hall', 'Catering']

const paidThisMonth = w => w.payments.some(p => p.date.startsWith(today().slice(0, 7)))
const isDue = w => !paidThisMonth(w) && w.day <= Number(today().slice(8, 10))
const FLOW = ['New', 'Preparing', 'Ready', 'Delivered']
const monthAdv = w => (w.advances || []).filter(a => a.date.startsWith(today().slice(0, 7))).reduce((s, a) => s + a.amount, 0)
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
const printBill = o => {
  const w = window.open('', '_blank'); if (!w) return
  w.document.write(`<html><body style="font-family:sans-serif;max-width:320px;margin:auto"><h2 style="text-align:center;margin-bottom:0">Raaj Rasoi Restaurant & Hotel</h2><p style="text-align:center;margin-top:4px">Nima Morr, NH-139, Daudnagar<br>Ph: 99736 64990</p><hr>${o.items.map(i => `<div style="display:flex;justify-content:space-between"><span>${esc(i.name)} x ${i.q}</span><span>${i.price * i.q}</span></div>`).join('')}<hr><b>Total: Rs ${o.total}</b><p>${esc(o.name)} | ${o.type}<br>${o.date} ${o.time || ''}</p><p style="text-align:center">Thank you! Visit again.</p></body></html>`)
  w.document.close(); w.print()
}

function Stat({ label, value, warn }) {
  return <div className={`rounded-xl p-4 ${warn ? 'bg-red-50 ring-1 ring-red-200' : 'bg-white shadow-sm'}`}><div className="text-sm text-ink/70">{label}</div><div className="mt-1 text-2xl font-bold text-maroon">{value}</div></div>
}

export default function AdminPanel({ bookings, setBookings, rooms, setRooms, workers, setWorkers, orders, setOrders, expenses, setExpenses, menuTab, toast }) {
  const [ok, setOk] = useState(false)
  const [pin, setPin] = useState('')
  const [tab, setTab] = useState('dash')
  const [src, setSrc] = useState('All')
  const [nb, setNb] = useState({ name: '', phone: '', type: 'Room', date: today(), guests: '2', amount: '', paid: '' })
  const [nr, setNr] = useState({ name: '', type: 'AC', price: '' })
  const [nw, setNw] = useState({ name: '', role: '', salary: '', day: '1' })
  const [adv, setAdv] = useState({})
  const [ne, setNe] = useState({ cat: 'Groceries', note: '', amount: '' })

  if (!ok) return (
    <section className="mx-auto max-w-sm px-4 py-14">
      <div className={card + ' text-center'}>
        <Lock className="mx-auto text-maroon" />
        <h1 className="mt-2 font-display text-2xl text-maroon">Owner login</h1>
        <input className={inp + ' mt-4 text-center text-2xl tracking-widest'} type="password" inputMode="numeric" maxLength={4} value={pin} onChange={e => setPin(e.target.value)} placeholder="----" />
        <button className={pbtn + ' mt-3 w-full'} onClick={() => pin === '1234' ? setOk(true) : toast('Wrong PIN. Try again.')}>Open Admin Panel</button>
        <button className="mt-3 text-sm text-maroon underline" onClick={() => setPin('1234')}>Demo PIN: 1234 (Click to auto-fill)</button>
      </div>
    </section>
  )

  const month = today().slice(0, 7)
  const live = bookings.filter(b => b.status !== 'Cancelled')
  const todayBk = live.filter(b => b.date === today())
  const pending = bookings.filter(b => b.status === 'Pending')
  const balance = live.filter(b => b.status !== 'Completed' && Number(b.amount) - Number(b.paid) > 0)
  const dueW = workers.filter(isDue)
  const income = live.filter(b => b.date.startsWith(month)).reduce((s, b) => s + Number(b.paid), 0)
  const salaryPaid = workers.reduce((s, w) => s + w.payments.filter(p => p.date.startsWith(month)).reduce((a, p) => a + p.amount, 0), 0)

  const addBooking = () => {
    if (!nb.name.trim() || !nb.date) return toast('Enter customer name and date.')
    setBookings(b => [{ ...nb, id: Date.now(), amount: Number(nb.amount) || 0, paid: Number(nb.paid) || 0, source: 'Offline', status: 'Confirmed' }, ...b])
    setNb({ ...nb, name: '', phone: '', amount: '', paid: '' })
    toast('Offline booking saved.')
  }
  const updB = (id, p) => setBookings(b => b.map(x => x.id === id ? { ...x, ...p } : x))
  const addRoom = () => {
    if (!nr.name.trim() || !(Number(nr.price) > 0)) return toast('Enter room name and price.')
    setRooms(r => [...r, { ...nr, id: Date.now(), price: Number(nr.price), status: 'Available' }])
    setNr({ name: '', type: 'AC', price: '' }); toast('Room added.')
  }
  const addWorker = () => {
    if (!nw.name.trim() || !(Number(nw.salary) > 0)) return toast('Enter worker name and salary.')
    setWorkers(w => [...w, { ...nw, id: Date.now(), salary: Number(nw.salary), day: Number(nw.day) || 1, payments: [] }])
    setNw({ name: '', role: '', salary: '', day: '1' }); toast('Worker added.')
  }
  const mark = w => setWorkers(ws => ws.map(x => { if (x.id !== w.id) return x; const a = x.att || []; return { ...x, att: a.includes(today()) ? a.filter(d => d !== today()) : [...a, today()] } }))
  const giveAdv = w => { const v = Number(adv[w.id]); if (!(v > 0)) return toast('Enter advance amount.'); setWorkers(ws => ws.map(x => x.id === w.id ? { ...x, advances: [...(x.advances || []), { date: today(), amount: v }] } : x)); setAdv({ ...adv, [w.id]: '' }); toast('Advance saved.') }
  const pay = w => { const amt = Math.max(0, w.salary - monthAdv(w)); setWorkers(ws => ws.map(x => x.id === w.id ? { ...x, payments: [...x.payments, { date: today(), amount: amt }] } : x)); toast(`Salary paid to ${w.name}.`) }
  const bkInc = d => live.filter(b => b.date.startsWith(d)).reduce((s, b) => s + Number(b.paid), 0)
  const ordInc = d => orders.filter(o => o.status === 'Delivered' && o.date.startsWith(d)).reduce((s, o) => s + o.total, 0)
  const expSum = d => expenses.filter(e => e.date.startsWith(d)).reduce((s, e) => s + e.amount, 0)
  const advMonth = workers.reduce((s, w) => s + monthAdv(w), 0)
  const addExpense = () => { if (!(Number(ne.amount) > 0)) return toast('Enter expense amount.'); setExpenses(x => [{ ...ne, id: Date.now(), date: today(), amount: Number(ne.amount) }, ...x]); setNe({ cat: 'Groceries', note: '', amount: '' }); toast('Expense saved.') }

  const tabs = [['dash', 'Dashboard', LayoutDashboard], ['book', 'Bookings', CalendarCheck], ['rooms', 'Rooms', BedDouble], ['orders', 'Kitchen Orders', ChefHat], ['staff', 'Workers & Salary', Users], ['report', 'Reports', BarChart3], ['menu', 'Menu & Offers', Utensils]]
  const shown = bookings.filter(b => src === 'All' || b.source === src)

  return (
    <section className="mx-auto max-w-6xl px-4 py-6">
      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map(([k, l, I]) => <button key={k} onClick={() => setTab(k)} className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 font-semibold ${tab === k ? 'bg-maroon text-white' : 'bg-white text-maroon ring-1 ring-maroon/30'}`}><I size={16} />{l}</button>)}
      </div>

      {tab === 'dash' && (
        <div className="mt-4 space-y-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Bookings today" value={todayBk.length} />
            <Stat label="Waiting for confirmation" value={pending.length} warn={pending.length > 0} />
            <Stat label="Rooms available" value={`${rooms.filter(r => r.status === 'Available').length} / ${rooms.length}`} />
            <Stat label="Salary due now" value={dueW.length} warn={dueW.length > 0} />
            <Stat label="Booking money received (this month)" value={inr(income)} />
            <Stat label="Salary paid (this month)" value={inr(salaryPaid)} />
          </div>
          <div className={card}>
            <h2 className="flex items-center gap-2 text-lg font-bold"><AlertCircle size={18} className="text-maroon" />Today's tasks ({today()})</h2>
            <ul className="mt-3 space-y-2">
              {orders.filter(o => o.status === 'New').map(o => <li key={o.id}>New order: <b>{o.name}</b>, {inr(o.total)} ({o.type}). Send to kitchen</li>)}
              {todayBk.map(b => <li key={b.id}>Booking today: <b>{b.name}</b>, {b.type}, {b.guests} guests ({b.source})</li>)}
              {pending.map(b => <li key={b.id}>Confirm online booking: <b>{b.name}</b> on {b.date}. Call {b.phone}</li>)}
              {balance.map(b => <li key={b.id}>Collect balance {inr(b.amount - b.paid)} from <b>{b.name}</b> ({b.date})</li>)}
              {dueW.map(w => <li key={w.id}>Pay salary {inr(w.salary)} to <b>{w.name}</b> ({w.role})</li>)}
              {!todayBk.length && !pending.length && !balance.length && !dueW.length && <li className="text-ink/60">All clear. Nothing pending today.</li>}
            </ul>
          </div>
        </div>
      )}

      {tab === 'book' && (
        <div className="mt-4 space-y-5">
          <div className={card}>
            <h2 className="font-bold">Add offline booking (phone or walk-in)</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input className={inp} placeholder="Customer name" value={nb.name} onChange={e => setNb({ ...nb, name: e.target.value })} />
              <input className={inp} placeholder="Phone" inputMode="tel" value={nb.phone} onChange={e => setNb({ ...nb, phone: e.target.value })} />
              <select className={inp} value={nb.type} onChange={e => setNb({ ...nb, type: e.target.value })}>{BK_TYPES.map(t => <option key={t}>{t}</option>)}</select>
              <input className={inp} type="date" value={nb.date} onChange={e => setNb({ ...nb, date: e.target.value })} />
              <input className={inp} type="number" min="1" placeholder="Guests" value={nb.guests} onChange={e => setNb({ ...nb, guests: e.target.value })} />
              <input className={inp} type="number" min="0" placeholder="Total amount (₹)" value={nb.amount} onChange={e => setNb({ ...nb, amount: e.target.value })} />
              <input className={inp} type="number" min="0" placeholder="Advance paid (₹)" value={nb.paid} onChange={e => setNb({ ...nb, paid: e.target.value })} />
              <button className={pbtn} onClick={addBooking}>Save booking</button>
            </div>
          </div>
          <div className="flex gap-2">{['All', 'Online', 'Offline'].map(s => <button key={s} onClick={() => setSrc(s)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${src === s ? 'bg-saffron text-maroon-dark' : 'bg-white ring-1 ring-maroon/30'}`}>{s}</button>)}</div>
          <div className="space-y-3">
            {shown.length === 0 && <p>No bookings yet. Online enquiries from the Rooms page and offline bookings you add will appear here.</p>}
            {[...shown].sort((a, b) => a.date.localeCompare(b.date)).map(b => (
              <div key={b.id} className={card + ' flex flex-wrap items-center gap-3'}>
                <div className="min-w-48 flex-1">
                  <div className="font-bold">{b.name} <span className={`ml-1 rounded px-2 py-0.5 text-xs ${b.source === 'Online' ? 'bg-blue-100 text-blue-800' : 'bg-saffron-soft text-maroon-dark'}`}>{b.source}</span></div>
                  <div className="text-sm text-ink/70">{b.type} on {b.date}, {b.guests} guests. {b.phone}</div>
                </div>
                <label className="text-sm">Total<input className="ml-1 w-20 rounded border px-2 py-1" type="number" min="0" value={b.amount} onChange={e => updB(b.id, { amount: Number(e.target.value) })} /></label>
                <label className="text-sm">Paid<input className="ml-1 w-20 rounded border px-2 py-1" type="number" min="0" value={b.paid} onChange={e => updB(b.id, { paid: Number(e.target.value) })} /></label>
                <span className="text-sm font-semibold text-maroon">Balance {inr(b.amount - b.paid)}</span>
                <select className="rounded border px-2 py-1" value={b.status} onChange={e => updB(b.id, { status: e.target.value })}>{BK_STATUS.map(s => <option key={s}>{s}</option>)}</select>
                <button aria-label="Delete" className="text-red-700" onClick={() => setBookings(x => x.filter(y => y.id !== b.id))}><Trash2 size={18} /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'rooms' && (
        <div className="mt-4 space-y-5">
          <div className={card}>
            <h2 className="font-bold">Add room</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <input className={inp} placeholder="Room name or number" value={nr.name} onChange={e => setNr({ ...nr, name: e.target.value })} />
              <select className={inp} value={nr.type} onChange={e => setNr({ ...nr, type: e.target.value })}><option>AC</option><option>Non-AC</option></select>
              <input className={inp} type="number" min="1" placeholder="Price per night (₹)" value={nr.price} onChange={e => setNr({ ...nr, price: e.target.value })} />
              <button className={pbtn} onClick={addRoom}>Add room</button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map(r => (
              <div key={r.id} className={card}>
                <div className="flex items-start justify-between"><div><div className="font-bold">{r.name}</div><div className="text-sm text-ink/70">{r.type}, {inr(r.price)} / night</div></div>
                  <button aria-label="Delete" className="text-red-700" onClick={() => setRooms(x => x.filter(y => y.id !== r.id))}><Trash2 size={18} /></button></div>
                <select className={`mt-3 w-full rounded border px-2 py-1.5 font-semibold ${r.status === 'Available' ? 'text-leaf' : r.status === 'Occupied' ? 'text-red-700' : 'text-saffron'}`} value={r.status} onChange={e => setRooms(x => x.map(y => y.id === r.id ? { ...y, status: e.target.value } : y))}>{ROOM_STATUS.map(s => <option key={s}>{s}</option>)}</select>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'staff' && (
        <div className="mt-4 space-y-5">
          <div className={card}>
            <h2 className="font-bold">Add worker</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-5">
              <input className={inp} placeholder="Name" value={nw.name} onChange={e => setNw({ ...nw, name: e.target.value })} />
              <input className={inp} placeholder="Work (cook, waiter...)" value={nw.role} onChange={e => setNw({ ...nw, role: e.target.value })} />
              <input className={inp} type="number" min="1" placeholder="Monthly salary (₹)" value={nw.salary} onChange={e => setNw({ ...nw, salary: e.target.value })} />
              <input className={inp} type="number" min="1" max="31" placeholder="Salary day (1-31)" value={nw.day} onChange={e => setNw({ ...nw, day: e.target.value })} />
              <button className={pbtn} onClick={addWorker}>Add worker</button>
            </div>
          </div>
          <div className="space-y-3">
            {workers.map(w => {
              const last = w.payments.length ? w.payments[w.payments.length - 1].date : 'Never'
              return (
                <div key={w.id} className={card + ' flex flex-wrap items-center gap-3'}>
                  <div className="min-w-48 flex-1"><div className="font-bold">{w.name} <span className="text-sm font-normal text-ink/70">({w.role})</span></div>
                    <div className="text-sm text-ink/70">{inr(w.salary)} / month, salary day {w.day}. Last paid: {last}</div></div>
                  {paidThisMonth(w) ? <span className="rounded bg-leaf/15 px-3 py-1 font-semibold text-leaf">Paid this month</span>
                    : isDue(w) ? <span className="rounded bg-red-100 px-3 py-1 font-semibold text-red-700">Due now</span>
                      : <span className="rounded bg-cream px-3 py-1 text-sm">Due on day {w.day}</span>}
                  <div className="flex w-full flex-wrap items-center gap-2 border-t pt-3 text-sm">
                    <button className="rounded border px-3 py-1.5 font-semibold" onClick={() => mark(w)}>{(w.att || []).includes(today()) ? 'Present today ✓' : 'Mark present today'}</button>
                    <span>Present this month: <b>{(w.att || []).filter(d => d.startsWith(today().slice(0, 7))).length}</b> days</span>
                    <input className="w-24 rounded border px-2 py-1" type="number" min="1" placeholder="Advance ₹" value={adv[w.id] || ''} onChange={e => setAdv({ ...adv, [w.id]: e.target.value })} />
                    <button className="rounded border px-3 py-1.5 font-semibold" onClick={() => giveAdv(w)}>Give advance</button>
                    <span>Advance this month: <b>{inr(monthAdv(w))}</b></span>
                    <button className={pbtn + ' ml-auto'} disabled={paidThisMonth(w)} onClick={() => pay(w)}>Pay {inr(Math.max(0, w.salary - monthAdv(w)))}</button>
                  </div>
                  <button aria-label="Delete" className="text-red-700" onClick={() => setWorkers(x => x.filter(y => y.id !== w.id))}><Trash2 size={18} /></button>
                </div>
              )
            })}
            {workers.length === 0 && <p>No workers added yet.</p>}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="mt-4 space-y-3">
          {orders.length === 0 && <p>No orders yet. Orders sent from the Menu page appear here for the kitchen.</p>}
          {orders.map(o => { const i = FLOW.indexOf(o.status); return (
            <div key={o.id} className={card + ' flex flex-wrap items-center gap-3'}>
              <div className="min-w-56 flex-1">
                <div className="font-bold">{o.name} <span className="text-sm font-normal text-ink/70">{o.type}, {o.date} {o.time}</span></div>
                <div className="text-sm">{o.items.map(x => `${x.name} x ${x.q}`).join(', ')}</div>
                {o.type === 'Home Delivery' && <div className="text-sm text-ink/70">{o.address}</div>}
              </div>
              <span className="font-bold text-maroon">{inr(o.total)}</span>
              <span className={`rounded px-3 py-1 text-sm font-semibold ${o.status === 'New' ? 'bg-red-100 text-red-700' : o.status === 'Delivered' ? 'bg-leaf/15 text-leaf' : 'bg-saffron-soft text-maroon-dark'}`}>{o.status}</span>
              {i < FLOW.length - 1 && <button className={pbtn} onClick={() => setOrders(x => x.map(y => y.id === o.id ? { ...y, status: FLOW[i + 1] } : y))}>Mark {FLOW[i + 1]}</button>}
              <button className="flex items-center gap-1 rounded border px-3 py-2 text-sm font-semibold" onClick={() => printBill(o)}><Printer size={16} />Print bill</button>
            </div>
          ) })}
        </div>
      )}

      {tab === 'report' && (
        <div className="mt-4 space-y-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Income today" value={inr(bkInc(today()) + ordInc(today()))} />
            <Stat label="Expenses today" value={inr(expSum(today()))} />
            <Stat label="Income this month" value={inr(bkInc(month) + ordInc(month))} />
            <Stat label="Expenses this month" value={inr(expSum(month))} />
            <Stat label="Salary and advances this month" value={inr(salaryPaid + advMonth)} />
            <Stat label="Profit this month" value={inr(bkInc(month) + ordInc(month) - expSum(month) - salaryPaid - advMonth)} />
          </div>
          <div className={card}>
            <h2 className="font-bold">Add expense</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <select className={inp} value={ne.cat} onChange={e => setNe({ ...ne, cat: e.target.value })}>{['Groceries', 'Gas', 'Electricity', 'Repairs', 'Other'].map(c => <option key={c}>{c}</option>)}</select>
              <input className={inp} placeholder="Note (optional)" value={ne.note} onChange={e => setNe({ ...ne, note: e.target.value })} />
              <input className={inp} type="number" min="1" placeholder="Amount (₹)" value={ne.amount} onChange={e => setNe({ ...ne, amount: e.target.value })} />
              <button className={pbtn} onClick={addExpense}>Save expense</button>
            </div>
            <div className="mt-4 divide-y">
              {expenses.slice(0, 15).map(e => <div key={e.id} className="flex items-center justify-between py-2"><span>{e.date}, {e.cat}{e.note ? `, ${e.note}` : ''}</span><span className="flex items-center gap-3 font-semibold">{inr(e.amount)}<button aria-label="Delete" className="text-red-700" onClick={() => setExpenses(x => x.filter(y => y.id !== e.id))}><Trash2 size={16} /></button></span></div>)}
              {expenses.length === 0 && <p className="text-ink/60">No expenses saved yet.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === 'menu' && menuTab}
    </section>
  )
}
