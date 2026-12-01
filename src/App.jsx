import { useState } from "react";
import toast, { Toaster } from "react-hot-toast";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

const initial = {
  fullName: "", username: "", email: "", phone: "",
  password: "", confirmPassword: "", gender: "", dateOfBirth: "",
};

const rules = {
  fullName: (v) => (v.trim().length >= 3 ? "" : "Enter your full name (min 3 characters)."),
  username: (v) => (/^[a-zA-Z0-9_]{3,20}$/.test(v) ? "" : "3-20 characters: letters, numbers, underscore."),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Enter a valid email address."),
  phone: (v) => (/^\+?[0-9]{10,15}$/.test(v.replace(/[\s-]/g, "")) ? "" : "Enter a valid phone number (10-15 digits)."),
  password: (v) => (/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(v) ? "" : "Min 8 characters with upper, lower case and a number."),
  gender: (v) => (v ? "" : "Select a gender."),
  dateOfBirth: (v) => {
    if (!v) return "Select your date of birth.";
    const age = (Date.now() - new Date(v)) / (365.25 * 24 * 3600 * 1000);
    return age >= 13 && age <= 120 ? "" : "You must be at least 13 years old.";
  },
};

const validateField = (name, value, form) => {
  if (name === "confirmPassword") return value === form.password ? "" : "Passwords do not match.";
  return rules[name] ? rules[name](value) : "";
};

const strength = (p) => {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
};
const strengthLabel = ["Too weak", "Weak", "Fair", "Good", "Strong"];

function Field({ label, name, form, errors, onChange, onBlur, type = "text", children, ...rest }) {
  return (
    <div className={`field ${errors[name] ? "has-error" : ""}`}>
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} value={form[name]} onChange={onChange} onBlur={onBlur} {...rest} />
      {errors[name] && <span className="error">{errors[name]}</span>}
      {children}
    </div>
  );
}

export default function App() {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [done, setDone] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    setForm(next);
    if (errors[name]) setErrors((p) => ({ ...p, [name]: validateField(name, value, next) }));
    if (name === "password" && next.confirmPassword)
      setErrors((p) => ({ ...p, confirmPassword: validateField("confirmPassword", next.confirmPassword, next) }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setErrors((p) => ({ ...p, [name]: validateField(name, value, form) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    Object.keys(initial).forEach((k) => {
      const msg = validateField(k, form[k], form);
      if (msg) found[k] = msg;
    });
    setErrors(found);
    if (Object.keys(found).length) return toast.error("Please fix the highlighted fields.");

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/users/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const text = await res.text();
      console.log("Status:", res.status, "Response:", text);

      let data = null;
      try { data = JSON.parse(text); } catch { /* not JSON */ }

      if (!res.ok || !data) {
        if (data?.errors) setErrors(data.errors);
        return toast.error(data?.message || `Server error (${res.status})`);
      }

      toast.success(data.message);
      setDone(data.user);
      setForm(initial);
      setErrors({});
    } catch (err) {
      console.error("Register error:", err);
      toast.error(`Request failed: ${err.message} | URL: ${API_URL}`);
    } finally {
      setLoading(false);
    }
  };

  const score = strength(form.password);
  const today = new Date().toISOString().split("T")[0];
  const fp = { form, errors, onChange: handleChange, onBlur: handleBlur };
  const pwType = showPw ? "text" : "password";

  return (
    <div className="page">
      <Toaster position="top-right" toastOptions={{ style: { fontFamily: "DM Sans, sans-serif" } }} />

      <aside className="brand">
        <div className="brand-inner">
          <span className="logo">●</span>
          <h1>Start with a name. Leave with an account.</h1>
          <p>Create your profile in under a minute. Your details are stored securely and your password is encrypted.</p>
        </div>
      </aside>

      <main className="panel">
        {done ? (
          <div className="success">
            <div className="check">✓</div>
            <h2>Welcome, {done.fullName.split(" ")[0]}</h2>
            <p>Your account <strong>@{done.username}</strong> is ready. We saved {done.email} to your profile.</p>
            <button className="btn" onClick={() => setDone(null)}>Register another account</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <h2>Create your account</h2>
            <p className="sub">Fill in your details to get started.</p>

            <div className="grid">
              <Field label="Full name" name="fullName" placeholder="Ayesha Khan" autoComplete="name" {...fp} />
              <Field label="Username" name="username" placeholder="ayesha_k" autoComplete="username" {...fp} />
              <Field label="Email" name="email" type="email" placeholder="ayesha@example.com" autoComplete="email" {...fp} />
              <Field label="Phone number" name="phone" type="tel" placeholder="+923001234567" autoComplete="tel" {...fp} />

              <Field label="Password" name="password" type={pwType} placeholder="••••••••" autoComplete="new-password" {...fp}>
                {form.password && (
                  <div className="meter" aria-live="polite">
                    <div className="bars">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= score ? `on s${score}` : ""} />)}</div>
                    <small>{strengthLabel[score]}</small>
                  </div>
                )}
              </Field>
              <Field label="Confirm password" name="confirmPassword" type={pwType} placeholder="••••••••" autoComplete="new-password" {...fp} />

              <label className="check-row">
                <input type="checkbox" checked={showPw} onChange={() => setShowPw(!showPw)} /> Show passwords
              </label>

              <Field label="Date of birth" name="dateOfBirth" type="date" max={today} {...fp} />

              <div className={`field ${errors.gender ? "has-error" : ""}`}>
                <label>Gender</label>
                <div className="seg">
                  {["male", "female", "other"].map((g) => (
                    <label key={g} className={form.gender === g ? "active" : ""}>
                      <input type="radio" name="gender" value={g} checked={form.gender === g} onChange={handleChange} />
                      {g[0].toUpperCase() + g.slice(1)}
                    </label>
                  ))}
                </div>
                {errors.gender && <span className="error">{errors.gender}</span>}
              </div>
            </div>

            <button className="btn" type="submit" disabled={loading}>
              {loading ? <><span className="spinner" /> Creating account…</> : "Create account"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}