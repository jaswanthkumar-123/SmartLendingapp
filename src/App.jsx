import { useEffect, useState } from "react";
import { api, json } from "./api";
import "./App.css";

const FIELDS = [
  ["monthly_income", "Monthly income (INR)", 40000],
  ["existing_debt", "Existing debt (INR)", 5000],
  ["loan_amount", "Loan amount (INR)", 100000],
  ["tenure_months", "Tenure (months)", 12],
  ["missed_payments", "Past missed payments", 1],
  ["employment_years", "Years employed", 2],
];

const fmt = (n) => Number(n).toLocaleString("en-IN");

function Login({ onLogin, say, fail }) {
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [cred, setCred] = useState(null);

  async function login(e) {
    e.preventDefault();
    try {
      onLogin(await json("/api/auth/login", { method: "POST", body: { username: u, password: p } }));
    } catch (err) { fail(err); }
  }

  async function register() {
    try {
      const r = await json("/api/auth/register", { method: "POST", body: { username: u, password: p } });
      setCred(r.credential);
      say("Registered with a demo digital identity. You can log in now.");
    } catch (err) { fail(err); }
  }

  return (
    <div className="card narrow">
      <h2>Sign in</h2>
      <form onSubmit={login} className="stack">
        <input placeholder="Username" value={u} onChange={(e) => setU(e.target.value)} />
        <input type="password" placeholder="Password" value={p} onChange={(e) => setP(e.target.value)} />
        <div className="row">
          <button type="submit">Log in</button>
          <button type="button" className="ghost" onClick={register}>Register as borrower</button>
        </div>
      </form>
      <p className="hint">Demo accounts, password demo123: borrower1, lender1, admin1, auditor1</p>
      {cred && (
        <>
          <h3>Signed identity credential</h3>
          <pre>{JSON.stringify(cred, null, 2)}</pre>
        </>
      )}
    </div>
  );
}

function Header({ session, onLogout, say, fail }) {
  async function verifyCred() {
    try {
      const r = await json("/api/auth/verify-credential", { method: "POST", body: session.credential });
      say(r.valid ? "Credential signature is valid." : "Credential signature is INVALID.", r.valid ? "ok" : "err");
    } catch (e) { fail(e); }
  }
  return (
    <div className="card row between">
      <div>
        <b>{session.username}</b> ({session.role})
        <div className="hint">{session.credential.payload.did}</div>
      </div>
      <div className="row">
        <button className="ghost" onClick={verifyCred}>Verify my credential</button>
        <button onClick={onLogout}>Log out</button>
      </div>
    </div>
  );
}

function ApplyForm({ token, say, fail, done }) {
  const [v, setV] = useState(Object.fromEntries(FIELDS.map(([k, , d]) => [k, d])));
  const [purpose, setPurpose] = useState("");

  async function submit(e) {
    e.preventDefault();
    try {
      const nums = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Number(x)]));
      const loan = await json("/api/loans", { method: "POST", body: { ...nums, purpose }, token });
      say(`Application ${loan.id} submitted. Risk band: ${loan.risk.risk_band}`);
      done();
    } catch (err) { fail(err); }
  }

  return (
    <form className="card stack" onSubmit={submit}>
      <h3>New loan application</h3>
      <div className="grid">
        {FIELDS.map(([k, label]) => (
          <label key={k}>{label}
            <input type="number" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <label>Purpose
        <input value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Laptop and course fees" />
      </label>
      <div><button type="submit">Submit application</button></div>
    </form>
  );
}

function LoanCard({ loan, role, token, reload, say, fail, openTimeline }) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const c = loan.contract;
  const pct = Math.min(100, (c.paid / c.total) * 100);

  async function act(path, body, okMsg) {
    try {
      await json(path, { method: "POST", body, token });
      say(okMsg);
    } catch (e) { fail(e); }
    reload();
  }

  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    try {
      const r = await json(`/api/loans/${loan.id}/document`, { method: "POST", form, token });
      say(`Stored in decentralized storage. CID: ${r.cid}`);
    } catch (err) { fail(err); }
    e.target.value = "";
    reload();
  }

  async function download(d) {
    try {
      const res = await api(`/api/documents/${d.cid}`, { token });
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = d.name;
      a.click();
      URL.revokeObjectURL(url);
      say("Retrieved by CID. Content hash matches the CID.");
    } catch (e) { fail(e); }
  }

  return (
    <div className="card stack">
      <div className="row between">
        <b>{loan.id}</b>
        <span className="hint">borrower: {loan.borrower}</span>
        <span className="badge" style={{ background: "#e0f2f1" }}>{c.state}</span>
      </div>
      <div>
        INR {fmt(c.principal)} for {c.tenure} months. Total payable INR {fmt(c.total)}.
        <div className="bar"><div style={{ width: pct + "%" }} /></div>
        <span className="hint">Repaid INR {fmt(c.paid)} of {fmt(c.total)}</span>
      </div>
      <div>
        AI risk: <span className={`badge ${loan.risk.risk_band}`}>{loan.risk.risk_band}</span>{" "}
        ({(loan.risk.default_probability * 100).toFixed(1)}% default probability)
        <ul>
          {loan.risk.top_factors.map((f) => (
            <li key={f.feature}>{f.feature.replaceAll("_", " ")}: {f.effect} ({f.impact})</li>
          ))}
        </ul>
        <span className="hint">{loan.risk.note}</span>
      </div>
      {loan.decision && (
        <div className="hint">
          Decision by {loan.decision.by}: {loan.decision.approved ? "approved" : "rejected"}. Reason: {loan.decision.reason}
        </div>
      )}
      <div>
        <b>Documents</b>
        {loan.documents.length === 0 && <div className="hint">No documents yet.</div>}
        {loan.documents.map((d) => (
          <div key={d.cid} className="row">
            <code>{d.name}: {d.cid}</code>
            <button className="ghost" onClick={() => download(d)}>Retrieve</button>
          </div>
        ))}
        {(role === "borrower" || role === "lender") && <input type="file" onChange={upload} />}
      </div>

      {role === "lender" && (
        <div className="row">
          <input placeholder="Reason for decision" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button onClick={() => act(`/api/loans/${loan.id}/decision`, { approve: true, reason }, "Loan approved.")}>Approve</button>
          <button className="danger" onClick={() => act(`/api/loans/${loan.id}/decision`, { approve: false, reason }, "Loan rejected.")}>Reject</button>
          <button className="ghost" onClick={() => act(`/api/loans/${loan.id}/disburse`, undefined, "Disbursed (demo tokens).")}>Disburse</button>
        </div>
      )}
      {role === "borrower" && (
        <div className="row">
          <input type="number" placeholder="Repayment amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <button onClick={() => act(`/api/loans/${loan.id}/repay`, { amount: Number(amount) }, "Repayment recorded.")}>Repay</button>
        </div>
      )}
      <div><button className="ghost" onClick={() => openTimeline(loan.id)}>View timeline</button></div>
    </div>
  );
}

function Timeline({ data, onClose }) {
  return (
    <div className="card">
      <div className="row between">
        <h3>Timeline for {data.id}</h3>
        <button className="ghost" onClick={onClose}>Close</button>
      </div>
      <ol className="timeline">
        {data.events.map((e) => (
          <li key={e.idx}>
            <b>{e.event}</b> by {e.actor}
            <div className="hint">
              {new Date(e.ts * 1000).toLocaleString()}, block #{e.idx}, hash {e.hash.slice(0, 12)}
            </div>
            <code>{e.data}</code>
          </li>
        ))}
      </ol>
    </div>
  );
}

function LedgerPanel({ token, role, say, fail }) {
  const [events, setEvents] = useState([]);
  const [status, setStatus] = useState(null);
  const [idx, setIdx] = useState("");

  async function load() {
    try { setEvents(await json("/api/ledger", { token })); } catch (e) { fail(e); }
  }
  useEffect(() => { load(); }, []);

  async function verify() {
    try {
      setStatus(await json("/api/ledger/verify", { token }));
      await load();
    } catch (e) { fail(e); }
  }

  async function change(kind) {
    try {
      await json(`/api/ledger/${kind}/${idx}`, { method: "POST", token });
      say(kind === "tamper" ? `Block ${idx} was altered (demo).` : `Block ${idx} restored.`);
      await verify();
    } catch (e) { fail(e); }
  }

  return (
    <div className="card stack">
      <h3>Ledger</h3>
      <div className="row">
        <button onClick={verify}>Verify ledger</button>
        {status && (
          <span className={`notice ${status.valid ? "ok" : "err"}`} style={{ margin: 0 }}>
            {status.valid
              ? `Valid: ${status.total_blocks} blocks, no changes detected.`
              : `TAMPERING DETECTED at block #${status.broken_at}.`}
          </span>
        )}
      </div>
      {(role === "admin" || role === "auditor") && (
        <div className="row">
          <input type="number" placeholder="Block #" value={idx} onChange={(e) => setIdx(e.target.value)} />
          <button className="danger" onClick={() => change("tamper")}>Simulate tampering</button>
          <button className="ghost" onClick={() => change("restore")}>Restore block</button>
        </div>
      )}
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>#</th><th>Loan</th><th>Event</th><th>Actor</th><th>Hash</th></tr></thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.idx}>
                <td>{e.idx}</td><td>{e.loan_id}</td><td>{e.event}</td><td>{e.actor}</td>
                <td>{e.hash.slice(0, 14)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Dashboard({ session, say, fail }) {
  const { token, role } = session;
  const [loans, setLoans] = useState([]);
  const [timeline, setTimeline] = useState(null);
  const [users, setUsers] = useState([]);

  async function reload() {
    try { setLoans(await json("/api/loans", { token })); } catch (e) { fail(e); }
  }

  useEffect(() => {
    reload();
    if (role === "admin") json("/api/admin/users", { token }).then(setUsers).catch(fail);
  }, []);

  async function openTimeline(id) {
    try { setTimeline({ id, events: await json(`/api/loans/${id}/timeline`, { token }) }); }
    catch (e) { fail(e); }
  }

  return (
    <>
      {role === "borrower" && <ApplyForm token={token} say={say} fail={fail} done={reload} />}
      {role === "admin" && (
        <div className="card">
          <h3>Demo users</h3>
          <table>
            <thead><tr><th>User</th><th>Role</th><th>DID</th></tr></thead>
            <tbody>{users.map((u) => <tr key={u.username}><td>{u.username}</td><td>{u.role}</td><td>{u.did}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      {timeline && <Timeline data={timeline} onClose={() => setTimeline(null)} />}
      <h3>{role === "borrower" ? "My loans" : "All loans"}</h3>
      {loans.length === 0 && <div className="card hint">No loans yet.</div>}
      {loans.map((l) => (
        <LoanCard key={l.id} loan={l} role={role} token={token} reload={reload}
          say={say} fail={fail} openTimeline={openTimeline} />
      ))}
      {role !== "borrower" && <LedgerPanel token={token} role={role} say={say} fail={fail} />}
    </>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [notice, setNotice] = useState(null);
  const say = (text, kind = "ok") => setNotice({ text, kind });
  const fail = (e) => say(e.message || String(e), "err");

  return (
    <div className="app">
      <h1>FinChain Smart Lending</h1>
      {notice && <div className={`notice ${notice.kind}`} onClick={() => setNotice(null)}>{notice.text}</div>}
      {!session ? (
        <Login onLogin={(s) => { setSession(s); setNotice(null); }} say={say} fail={fail} />
      ) : (
        <>
          <Header session={session} onLogout={() => { setSession(null); setNotice(null); }} say={say} fail={fail} />
          <Dashboard key={session.token} session={session} say={say} fail={fail} />
        </>
      )}
    </div>
  );
}