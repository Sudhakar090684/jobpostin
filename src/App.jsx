import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "./supabase.js";

const formatSalary = (value) =>
  value ? `₹${Math.round(value / 100000)}L` : "Competitive";

function useAuth() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return { session, loading };
}

function App() {
  const auth = useAuth();
  return (
    <div className="app-shell">
      <Header session={auth.session} />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/jobs" element={<Jobs session={auth.session} />} />
          <Route path="/register" element={<Register session={auth.session} />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/signin" element={auth.session ? <Navigate to="/profile" /> : <SignIn />} />
          <Route
            path="/profile"
            element={
              auth.loading ? <PageLoader /> : auth.session ? <Profile session={auth.session} /> : <Navigate to="/signin" />
            }
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

function Header({ session }) {
  const navigate = useNavigate();
  const logout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <header className="site-header">
      <div className="nav-wrap">
        <Link className="brand" to="/" aria-label="JobPostIn home">
          <span className="brand-mark">JP</span>
          <span>JobPostIn</span>
        </Link>
        <nav aria-label="Primary navigation">
          <NavLink to="/jobs">Find jobs</NavLink>
          <a href="#companies">Companies</a>
          <a href="#career">Career guide</a>
        </nav>
        <div className="nav-actions">
          {session ? (
            <>
              <Link className="text-button" to="/profile">My account</Link>
              <button className="button button-small button-outline" onClick={logout}>Sign out</button>
            </>
          ) : (
            <>
              <Link className="text-button" to="/signin">Sign in</Link>
              <Link className="button button-small" to="/register">Create account</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");

  const search = (event) => {
    event.preventDefault();
    navigate(`/jobs?q=${encodeURIComponent(query)}&location=${encodeURIComponent(location)}`);
  };

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">India's trusted career marketplace</p>
          <h1>Find work that moves your life forward.</h1>
          <p className="hero-copy">
            Search verified opportunities, save the roles you love, and manage every application from one secure profile.
          </p>
          <form className="search-panel" onSubmit={search}>
            <label>
              <span>What</span>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Job title or skill" />
            </label>
            <label>
              <span>Where</span>
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City or remote" />
            </label>
            <button className="button search-button" type="submit">Find jobs</button>
          </form>
          <div className="trust-row" aria-label="Platform highlights">
            <span><strong>Secure</strong> verified accounts</span>
            <span><strong>Fresh</strong> opportunities</span>
            <span><strong>Simple</strong> application tracking</span>
          </div>
        </div>
        <div className="hero-card" aria-label="Featured opportunity">
          <div className="hero-card-top"><span className="status-dot" /> Hiring now</div>
          <p className="company-monogram">TN</p>
          <h2>Senior Frontend Engineer</h2>
          <p>TechNova Labs · Bengaluru</p>
          <div className="chip-row"><span>Hybrid</span><span>₹22L–₹32L</span></div>
          <div className="match-meter"><span style={{ width: "92%" }} /></div>
          <small>Strong match for React and TypeScript</small>
        </div>
      </section>

      <section className="section" id="career">
        <div className="section-heading">
          <div><p className="eyebrow">Explore your path</p><h2>Find a job your way</h2></div>
          <Link to="/jobs">View all jobs <span aria-hidden="true">→</span></Link>
        </div>
        <div className="path-grid">
          {[
            ["⌂", "Remote jobs", "Build your career from anywhere in India.", "Remote"],
            ["01", "Fresher roles", "Start strong with internships and entry-level jobs.", "Internship"],
            ["{ }", "Technology", "Engineering, product, data, design and IT.", "Engineer"],
            ["↗", "Sales & marketing", "Help ambitious businesses grow.", "Marketing"],
          ].map(([icon, title, copy, q]) => (
            <Link className="path-card" key={title} to={`/jobs?q=${q}`}>
              <span className="path-icon">{icon}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
              <span className="card-arrow">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section company-section" id="companies">
        <div className="section-heading">
          <div><p className="eyebrow">Know before you apply</p><h2>Companies people trust</h2></div>
        </div>
        <div className="company-grid">
          {[
            ["TN", "TechNova Labs", "Enterprise software", "4.3"],
            ["FE", "FinEdge", "Financial technology", "4.1"],
            ["GC", "GreenCart", "E-commerce", "4.4"],
          ].map(([mark, name, category, rating]) => (
            <article className="company-card" key={name}>
              <span className="company-logo">{mark}</span>
              <div><h3>{name}</h3><p>{category}</p></div>
              <strong>★ {rating}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="cta-section">
        <div><p className="eyebrow light">Your next chapter</p><h2>Create one profile. Open more doors.</h2></div>
        <Link className="button button-light" to="/register">Get started securely</Link>
      </section>
    </>
  );
}

function Jobs({ session }) {
  const locationState = useLocation();
  const params = useMemo(() => new URLSearchParams(locationState.search), [locationState.search]);
  const [query, setQuery] = useState(params.get("q") || "");
  const [place, setPlace] = useState(params.get("location") || "");
  const [jobs, setJobs] = useState([]);
  const [saved, setSaved] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase.from("jobs").select("*").eq("is_active", true).order("created_at", { ascending: false });
      if (active) {
        if (error) setNotice(error.message);
        setJobs(data || []);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!session) return;
    supabase.from("saved_jobs").select("job_id").eq("user_id", session.user.id).then(({ data }) => {
      setSaved(new Set((data || []).map((item) => item.job_id)));
    });
  }, [session]);

  const filtered = jobs.filter((job) => {
    const q = query.toLowerCase();
    const l = place.toLowerCase();
    return (
      (!q || [job.title, job.company, ...(job.skills || [])].join(" ").toLowerCase().includes(q)) &&
      (!l || [job.location, job.work_mode].join(" ").toLowerCase().includes(l))
    );
  });

  const toggleSave = async (jobId) => {
    if (!session) return setNotice("Sign in to save jobs.");
    if (saved.has(jobId)) {
      await supabase.from("saved_jobs").delete().eq("user_id", session.user.id).eq("job_id", jobId);
      setSaved((current) => { const next = new Set(current); next.delete(jobId); return next; });
    } else {
      const { error } = await supabase.from("saved_jobs").insert({ user_id: session.user.id, job_id: jobId });
      if (error) return setNotice(error.message);
      setSaved((current) => new Set(current).add(jobId));
    }
  };

  const apply = async (jobId) => {
    if (!session) return setNotice("Sign in to apply for this role.");
    const { error } = await supabase.from("applications").insert({ user_id: session.user.id, job_id: jobId });
    setNotice(error?.code === "23505" ? "You already applied for this role." : error?.message || "Application submitted.");
  };

  return (
    <section className="page-section">
      <div className="page-intro">
        <p className="eyebrow">Fresh opportunities</p>
        <h1>Jobs picked for you</h1>
        <p>Real database results, protected saves, and application tracking.</p>
      </div>
      <div className="job-search">
        <label><span>Role or skill</span><input value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <label><span>Location</span><input value={place} onChange={(e) => setPlace(e.target.value)} /></label>
        <strong>{filtered.length} jobs</strong>
      </div>
      {notice && <div className="notice" role="status">{notice}</div>}
      <div className="jobs-layout">
        <aside className="filter-card">
          <h2>Refine results</h2>
          <label><input type="checkbox" /> Remote</label>
          <label><input type="checkbox" /> Full-time</label>
          <label><input type="checkbox" /> Entry level</label>
          <hr />
          <p>All opportunities are loaded from the secured JobPostIn database.</p>
        </aside>
        <div className="job-list">
          {loading ? <PageLoader /> : filtered.map((job) => (
            <article className="job-card" key={job.id}>
              <div className="job-card-main">
                <div className="job-title-row">
                  <div><p className="job-company">{job.company}</p><h2>{job.title}</h2></div>
                  <button className="save-button" onClick={() => toggleSave(job.id)} aria-label={saved.has(job.id) ? "Remove saved job" : "Save job"}>
                    {saved.has(job.id) ? "♥" : "♡"}
                  </button>
                </div>
                <p className="job-meta">{job.location} · {job.work_mode} · {job.employment_type}</p>
                <p>{job.description}</p>
                <div className="chip-row">{(job.skills || []).map((skill) => <span key={skill}>{skill}</span>)}</div>
              </div>
              <div className="job-card-side">
                <strong>{formatSalary(job.salary_min)}–{formatSalary(job.salary_max)}</strong>
                <button className="button button-small" onClick={() => apply(job.id)}>Quick apply</button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Register({ session }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  if (session) return <Navigate to="/profile" />;

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setMessage("");
    if (form.password.length < 8) return setMessage("Use at least 8 characters for your password.");
    if (form.password !== form.confirm) return setMessage("Passwords do not match.");
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: form.email.trim().toLowerCase(),
      password: form.password,
      options: { data: { full_name: form.fullName.trim(), phone: form.phone.trim() } },
    });
    setBusy(false);
    if (error) return setMessage(error.message);
    navigate("/verify", { state: { email: form.email.trim().toLowerCase(), phone: form.phone.trim() } });
  };

  return (
    <AuthLayout title="Create your jobseeker account" copy="Save jobs, apply faster, and keep every application in one place.">
      <form className="auth-form" onSubmit={submit}>
        <label><span>Full name</span><input required autoComplete="name" value={form.fullName} onChange={update("fullName")} placeholder="Asha Mehta" /></label>
        <label><span>Email address</span><input required type="email" autoComplete="email" value={form.email} onChange={update("email")} placeholder="you@example.com" /></label>
        <label><span>Mobile number</span><input required type="tel" autoComplete="tel" value={form.phone} onChange={update("phone")} placeholder="+91 98765 43210" /></label>
        <div className="two-columns">
          <label><span>Password</span><input required type="password" autoComplete="new-password" value={form.password} onChange={update("password")} /></label>
          <label><span>Confirm password</span><input required type="password" autoComplete="new-password" value={form.confirm} onChange={update("confirm")} /></label>
        </div>
        <label className="checkbox-row"><input required type="checkbox" /><span>I agree to the Terms and Privacy Policy.</span></label>
        {message && <div className="form-error" role="alert">{message}</div>}
        <button className="button button-block" disabled={busy}>{busy ? "Creating account…" : "Create secure account"}</button>
      </form>
      <p className="auth-switch">Already registered? <Link to="/signin">Sign in</Link></p>
    </AuthLayout>
  );
}

function Verify() {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(location.state?.email || "");
  const [phone, setPhone] = useState(location.state?.phone || "");
  const [emailOtp, setEmailOtp] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [stage, setStage] = useState("email");
  const [message, setMessage] = useState("Check your email for a confirmation link or 6-digit code.");
  const [busy, setBusy] = useState(false);

  const verifyEmail = async (event) => {
    event.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: emailOtp, type: "signup" });
    setBusy(false);
    if (error) return setMessage(error.message);
    if (phone) {
      const { error: phoneError } = await supabase.auth.updateUser({ phone });
      if (phoneError) return setMessage(`Email verified. Mobile verification requires an enabled SMS provider: ${phoneError.message}`);
      setStage("phone");
      setMessage("Email verified. Enter the 6-digit SMS code.");
    } else {
      navigate("/profile");
    }
  };

  const verifyPhone = async (event) => {
    event.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone, token: phoneOtp, type: "phone_change" });
    setBusy(false);
    if (error) return setMessage(error.message);
    navigate("/profile");
  };

  const resendEmail = async () => {
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setMessage(error?.message || "Verification email resent.");
  };

  return (
    <AuthLayout title="Verify your account" copy="Verification protects jobseekers and employers from fraudulent accounts.">
      <div className="stepper"><span className="active">1 Email</span><i /><span className={stage === "phone" ? "active" : ""}>2 Mobile</span></div>
      {stage === "email" ? (
        <form className="auth-form" onSubmit={verifyEmail}>
          <label><span>Email address</span><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label><span>Email verification code</span><input required inputMode="numeric" maxLength="6" value={emailOtp} onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ""))} placeholder="6-digit code" /></label>
          <div className="notice" role="status">{message}</div>
          <button className="button button-block" disabled={busy || emailOtp.length !== 6}>{busy ? "Verifying…" : "Verify email"}</button>
          <button className="link-button" type="button" onClick={resendEmail}>Resend verification email</button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={verifyPhone}>
          <label><span>Mobile number</span><input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
          <label><span>SMS verification code</span><input required inputMode="numeric" maxLength="6" value={phoneOtp} onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, ""))} placeholder="6-digit code" /></label>
          <div className="notice" role="status">{message}</div>
          <button className="button button-block" disabled={busy || phoneOtp.length !== 6}>{busy ? "Verifying…" : "Verify mobile"}</button>
        </form>
      )}
    </AuthLayout>
  );
}

function SignIn() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setBusy(false);
    if (error) return setMessage("Email or password is incorrect, or the account is not verified.");
    navigate("/profile");
  };

  const reset = async () => {
    if (!email) return setMessage("Enter your email address first.");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
    setMessage(error?.message || "Password reset instructions sent.");
  };

  return (
    <AuthLayout title="Welcome back" copy="Sign in to manage jobs, applications, and alerts.">
      <form className="auth-form" onSubmit={submit}>
        <label><span>Email address</span><input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label><span>Password</span><input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {message && <div className="notice" role="status">{message}</div>}
        <button className="button button-block" disabled={busy}>{busy ? "Signing in…" : "Sign in securely"}</button>
        <button className="link-button" type="button" onClick={reset}>Forgot password?</button>
      </form>
      <p className="auth-switch">New to JobPostIn? <Link to="/register">Create account</Link></p>
    </AuthLayout>
  );
}

function Profile({ session }) {
  const [profile, setProfile] = useState(null);
  const [applications, setApplications] = useState([]);
  const [savedCount, setSavedCount] = useState(0);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);

  const load = async () => {
    const [{ data: profileData }, { data: applicationData }, { count }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", session.user.id).single(),
      supabase.from("applications").select("*, jobs(title, company)").eq("user_id", session.user.id).order("created_at", { ascending: false }),
      supabase.from("saved_jobs").select("*", { count: "exact", head: true }).eq("user_id", session.user.id),
    ]);
    setProfile(profileData);
    setApplications(applicationData || []);
    setSavedCount(count || 0);
  };

  useEffect(() => { load(); }, [session.user.id]);

  const saveProfile = async (event) => {
    event.preventDefault();
    const { error } = await supabase.from("profiles").update({
      full_name: profile.full_name,
      headline: profile.headline,
      city: profile.city,
    }).eq("id", session.user.id);
    setMessage(error?.message || "Profile updated.");
    if (!error) setEditing(false);
  };

  if (!profile) return <PageLoader />;

  return (
    <section className="page-section profile-page">
      <div className="profile-banner">
        <div className="profile-avatar">{(profile.full_name || session.user.email).slice(0, 1).toUpperCase()}</div>
        <div><p className="eyebrow light">Verified jobseeker</p><h1>{profile.full_name || "Your profile"}</h1><p>{profile.headline || "Add a headline to help employers understand your strengths."}</p></div>
        <button className="button button-light" onClick={() => setEditing((value) => !value)}>{editing ? "Cancel" : "Edit profile"}</button>
      </div>
      {editing && (
        <form className="profile-form" onSubmit={saveProfile}>
          <label><span>Full name</span><input value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} /></label>
          <label><span>Professional headline</span><input value={profile.headline} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} /></label>
          <label><span>City</span><input value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} /></label>
          <button className="button">Save profile</button>
        </form>
      )}
      {message && <div className="notice">{message}</div>}
      <div className="stat-grid">
        <article><span>{applications.length}</span><p>Applications</p></article>
        <article><span>{savedCount}</span><p>Saved jobs</p></article>
        <article><span>{session.user.email_confirmed_at ? "Yes" : "No"}</span><p>Email verified</p></article>
        <article><span>{profile.phone_verified ? "Yes" : "Pending"}</span><p>Mobile verified</p></article>
      </div>
      <div className="dashboard-grid">
        <section className="dashboard-card">
          <div className="card-heading"><h2>Recent applications</h2><Link to="/jobs">Find more roles</Link></div>
          {applications.length ? applications.map((item) => (
            <div className="application-row" key={item.id}>
              <div><strong>{item.jobs?.title}</strong><p>{item.jobs?.company}</p></div>
              <span className="status-pill">{item.status}</span>
            </div>
          )) : <p className="empty-state">You have not applied yet. Your next opportunity is waiting.</p>}
        </section>
        <aside className="dashboard-card account-card">
          <h2>Account security</h2>
          <p><strong>Email</strong><br />{session.user.email}</p>
          <p><strong>Mobile</strong><br />{profile.phone || "Not added"}</p>
          <div className="security-line"><span className="status-dot" /> Supabase-secured session</div>
        </aside>
      </div>
    </section>
  );
}

function AuthLayout({ title, copy, children }) {
  return (
    <section className="auth-page">
      <div className="auth-benefits">
        <Link className="brand brand-light" to="/"><span className="brand-mark">JP</span><span>JobPostIn</span></Link>
        <div><p className="eyebrow light">Build your future</p><h1>One secure account for your entire job search.</h1></div>
        <ul>
          <li><span>✓</span> Verified profile and protected sign-in</li>
          <li><span>✓</span> Save jobs across devices</li>
          <li><span>✓</span> Track every application</li>
        </ul>
        <small>Passwords are encrypted and never stored by JobPostIn.</small>
      </div>
      <div className="auth-card">
        <div className="auth-heading"><p className="eyebrow">Jobseeker account</p><h2>{title}</h2><p>{copy}</p></div>
        {children}
      </div>
    </section>
  );
}

function PageLoader() {
  return <div className="loader" role="status"><span /> Loading…</div>;
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div><Link className="brand brand-light" to="/"><span className="brand-mark">JP</span><span>JobPostIn</span></Link><p>Helping people across India find work that fits their lives and ambitions.</p></div>
        <div><h3>Job seekers</h3><Link to="/jobs">Browse jobs</Link><Link to="/profile">My profile</Link></div>
        <div><h3>Account</h3><Link to="/register">Register</Link><Link to="/signin">Sign in</Link></div>
        <div><h3>Trust</h3><span>Secure authentication</span><span>Private profile data</span></div>
      </div>
      <div className="footer-bottom"><span>© 2026 JobPostIn</span><span>Made for careers in India</span></div>
    </footer>
  );
}

export default App;
