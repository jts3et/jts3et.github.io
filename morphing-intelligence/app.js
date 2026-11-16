/* Shared config, auth, and helpers for the Morphing Intelligence reading-group site. */
const SUPABASE_URL = 'https://tnasxupoydyoxibccovm.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRuYXN4dXBveWR5b3hpYmNjb3ZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkyMDM5NjksImV4cCI6MjA4NDc3OTk2OX0.JTXSnyDDl5Ta3s7fDtnGfWcuicuchwP5A5WhRZ_exIg';
const GROUP = 'malabou-2026';
const BUCKET = 'malabou-readings';
const ORGANIZERS = ['jtstec@iu.edu','stecj2700@gmail.com'];

const WEEKS = [
  {n:1, date:'Nov 6', title:'Translator’s Foreword, Preface, Introduction',
   files:[{id:'w1-malabou', label:'Malabou · 35 pp', path:'week1-malabou-foreword-preface-introduction.pdf', title:'Malabou, Foreword, Preface, Introduction'},
          {id:'w1-james', label:'James, Introduction to <i>Plasticity</i> · 12 pp', path:'week1-james-introduction-plasticity.pdf', title:'James, Introduction to Plasticity: The Promise of Explosion'}]},
  {n:2, date:'Nov 13', title:'Ch. 1, “g: Intelligence and Genetic Fate”',
   files:[{id:'w2', label:'Malabou, Ch. 1 · 38 pp', path:'week2-ch1-g.pdf', title:'Ch. 1, g: Intelligence and Genetic Fate'},
          {id:'w2-gould', label:'Gould, <i>The Mismeasure of Man</i>, ch. 6 · 89 pp', path:'week2-gould-mismeasure-ch6.pdf', title:'Gould, The Mismeasure of Man, ch. 6: The Real Error of Cyril Burt'}]},
  {n:3, date:'Nov 20', title:'Ch. 2, “The ‘Blue Brain’”',
   files:[{id:'w3', label:'Malabou, Ch. 2 · 42 pp', path:'week3-ch2-blue-brain.pdf', title:'Ch. 2, The “Blue Brain”'},
          {id:'w3-markram', label:'Markram, “The Blue Brain Project” (2006) · 8 pp', path:'week3-markram-blue-brain-project.pdf', title:'Markram, The Blue Brain Project'}]},
  {break:true, text:'Nov 27 · no meeting (Thanksgiving)'},
  {n:4, date:'Dec 4', title:'Ch. 3, “Like a Pollock Painting”',
   files:[{id:'w4', label:'Malabou, Ch. 3 · 42 pp', path:'week4-ch3-pollock.pdf', title:'Ch. 3, Like a Pollock Painting'},
          {id:'w4-bt', label:'Malabou, <i>Before Tomorrow</i>, excerpt', pending:true}]},
  {n:5, date:'Dec 11', title:'Conclusion and Postscript, “Artificial Intelligence: The Fourth Blow to Our Narcissism”',
   files:[{id:'w5', label:'Malabou, Conclusion + Postscript · 26 pp', path:'week5-conclusion-postscript.pdf', title:'Conclusion and Postscript'},
          {id:'w5-freud', label:'Freud, “A Difficulty in the Path of Psycho-Analysis” (1917)', pending:true}]},
  {n:6, date:'Dec 18', title:'Malabou and Derrida on the trace',
   files:[{id:'w6-derrida', label:'Derrida, “A Time for Farewells” · 23 pp', path:'week6-derrida-preface-future-of-hegel.pdf', title:'Derrida, A Time for Farewells: Heidegger (read by) Hegel (read by) Malabou'},
          {id:'w6-stec', label:'Stec, “Ontology After the Accident” · 24 pp', path:'week6-stec-ontology-after-the-accident.pdf', title:'Stec, Ontology After the Accident: Derrida, Malabou, and the Future of the Trace'},
          {id:'w6-malabou', label:'Malabou, “Are There Still Traces?” · 10 pp', path:'week6-malabou-are-there-still-traces.pdf', title:'Malabou, Are There Still Traces? Memory and the Obsolescence of the Paradigm of Inscription'}]},
  {n:0, date:'Notes', title:'Endnotes for all chapters of <i>Morphing Intelligence</i>',
   files:[{id:'notes', label:'Endnotes · 22 pp', path:'endnotes.pdf', title:'Endnotes, Morphing Intelligence'}]}
];
const FILES = {}; WEEKS.forEach(w => (w.files||[]).forEach(f => { f.week = w; if (f.path) FILES[f.id] = f; }));

const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
let user = null, displayName = '', authBusy = false;
const $ = id => document.getElementById(id);

function gateMsg(t, cls){ const m=$('gateMsg'); if(m){ m.textContent=t||''; m.className='gate-msg '+(cls||''); } }
function toast(t){ const e=$('toast'); if(!e) return; e.textContent=t; e.classList.add('on'); setTimeout(()=>e.classList.remove('on'),2200); }
/* Curly quotes and apostrophes for typed notes. */
function curl(t){
  return (t||'')
    .replace(/(^|[\s(\[{\u2014\u2013"-])'/g, '$1\u2018').replace(/'/g, '\u2019')
    .replace(/(^|[\s(\[{\u2014\u2013\u2018-])"/g, '$1\u201C').replace(/"/g, '\u201D')
    .replace(/\.\.\./g, '\u2026');
}
function esc(t){ const d=document.createElement('div'); d.textContent=t||''; return d.innerHTML; }
function seen(){ try { return JSON.parse(localStorage.getItem('mi_seen')||'{}'); } catch(e){ return {}; } }
function markSeen(id){ try { const s=seen(); s[id]=1; localStorage.setItem('mi_seen', JSON.stringify(s)); } catch(e){} }

async function signIn(){
  const email = $('gateEmail').value.trim().toLowerCase(), password = $('gatePw').value;
  if (!email || !password) return gateMsg('Enter your email address and password.', 'err');
  gateMsg('Signing in…');
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) gateMsg(/invalid/i.test(error.message) ? 'Wrong email or password. Use the address and password from the invitation email.' : error.message, 'err');
}
async function signOut(){ await db.auth.signOut(); location.href = 'index.html'; }

/* "Email me my password": the OTP email template shows the assigned password stored in the
   user's metadata ({{ .Data.group_password }}); no link or code is involved. */
async function emailPassword(){
  const email = $('gateEmail').value.trim().toLowerCase();
  if (!email) return gateMsg('Enter your email address first.', 'err');
  gateMsg('Sending…');
  const { error } = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  if (error) return gateMsg(/signups not allowed|not found/i.test(error.message) ? 'That address is not on the invite list. Use the address the invitation reached you at, or write to jtstec@iu.edu.' : error.message, 'err');
  gateMsg('Sent. Your password is in the email; check spam if it does not arrive in a minute.', 'ok');
}
/* "Email me a link" (kept for recovery): Supabase sends a set-password link that returns to this site. */
let recovering = false;
async function emailLink(){
  const email = $('gateEmail').value.trim().toLowerCase();
  if (!email) return gateMsg('Enter your email address first.', 'err');
  gateMsg('Sending…');
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname.replace(/[^/]*$/, '') + 'index.html' });
  if (error) return gateMsg(error.message, 'err');
  gateMsg('Sent. Open the link in the email from Supabase and you will be asked to choose a password. Check spam if it does not arrive in a minute.', 'ok');
}
async function setPassword(){
  const pw = $('newPw').value;
  if (pw.length < 8) return gateMsg('Use at least 8 characters.', 'err');
  const { error } = await db.auth.updateUser({ password: pw });
  if (error) return gateMsg(error.message, 'err');
  recovering = false; $('setPwStep').hidden = true; $('pwStep').hidden = false; gateMsg('');
  const s = await db.auth.getSession(); if (s.data.session) afterAuth(s.data.session);
}

async function isMember(email){
  const { data, error } = await db.from('group_members').select('email, display_name').eq('group_slug', GROUP).ilike('email', email).maybeSingle();
  if (error) { console.warn(error); return null; }
  return data;
}
async function signedUrl(path, secs){
  const { data, error } = await db.storage.from(BUCKET).createSignedUrl(path, secs||3600);
  if (error) throw error; return data.signedUrl;
}

/* Each page defines onSignedIn(); this wires the gate to it.
   The membership check runs outside the auth callback (deferred), because calling the
   database from inside onAuthStateChange can deadlock the client's auth lock. */
async function afterAuth(session){
  if (authBusy) return; authBusy = true;
  try {
    const m = await isMember(session.user.email);
    if (!m) {
      gateMsg('This address (' + session.user.email + ') is not on the invite list. Sign in with the address the invitation reached you at, or write to jtstec@iu.edu.', 'err');
      document.body.classList.add('out'); await db.auth.signOut(); return;
    }
    if (user && user.id === session.user.id) return;
    user = session.user; displayName = m.display_name || session.user.email;
    $('gate').hidden = true; document.body.classList.add('in'); document.body.classList.remove('out');
    const who=$('whoName'); if (who) who.textContent = displayName;
    if (typeof onSignedIn === 'function') onSignedIn();
  } finally { authBusy = false; }
}
db.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY' || (session && /type=recovery/.test(location.hash))) {
    recovering = true; $('gate').hidden=false; document.body.classList.add('out');
    const a=$('pwStep'), b=$('setPwStep'); if (a) a.hidden = true; if (b) { b.hidden = false; $('newPw').focus(); }
    gateMsg('Choose a password for the reading group.', 'ok'); return;
  }
  if (!session?.user) { $('gate').hidden=false; document.body.classList.remove('in'); document.body.classList.add('out'); user = null; return; }
  if (recovering) return;
  if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') setTimeout(() => afterAuth(session), 0);
});
