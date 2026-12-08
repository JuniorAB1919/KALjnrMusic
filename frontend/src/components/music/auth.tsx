import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  CircleAlert,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { authFormPayload, authRequest, AuthApiError, verifyEmail } from "@/lib/auth-api";
import { passwordRules, signupErrors, validEmail, type PreviewSearch } from "@/lib/music-ui";
import { destinationAfterAuth } from "@/lib/auth-navigation";
import { Logo, MusicScene } from "./brand";
export type AuthMode = "signup" | "login" | "forgot" | "reset" | "verify";
export function Alert({
  children,
  kind = "info",
}: {
  children: ReactNode;
  kind?: "info" | "error" | "success";
}) {
  return (
    <div className="alert-banner" data-kind={kind} role={kind === "error" ? "alert" : "status"}>
      {kind === "success" ? (
        <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
      ) : (
        <CircleAlert size={18} className="shrink-0 mt-0.5" />
      )}
      <div>{children}</div>
    </div>
  );
}
export function Strength({ password }: { password: string }) {
  const rules = passwordRules(password);
  const score = rules.filter(Boolean).length;
  const labels = ["At least 8 characters", "One uppercase letter", "One number", "One symbol"];
  return (
    <div>
      <div
        className="strength-bars"
        aria-label={`Password strength: ${["Not entered", "Weak", "Fair", "Good", "Strong"][score]}`}
      >
        {[0, 1, 2, 3].map((i) => (
          <span key={i} data-active={i < score} />
        ))}
      </div>
      <div className="strength-label">
        <span>Password strength</span>
        <span>{["Not entered", "Weak", "Fair", "Good", "Strong"][score]}</span>
      </div>
      <div className="password-rules">
        {labels.map((label, i) => (
          <span key={label} data-valid={rules[i]}>
            {rules[i] ? <Check size={11} /> : <Circle size={8} />} {label}
          </span>
        ))}
      </div>
    </div>
  );
}
export function Field({
  id,
  label,
  value,
  onChange,
  error,
  password = false,
  strength = false,
  type = "text",
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
  password?: boolean;
  strength?: boolean;
  type?: string;
  autoComplete?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <div className={password ? "password-wrapper" : ""}>
        <input
          className="field-input"
          id={id}
          name={id}
          type={password ? (visible ? "text" : "password") : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : strength ? `${id}-strength` : undefined}
          placeholder={
            password
              ? "Enter your password"
              : id === "email"
                ? "you@example.com"
                : id === "username"
                  ? "Your username"
                  : id === "identity"
                    ? "Email or username"
                    : undefined
          }
        />
        {password && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="password-toggle text-muted-foreground"
            onClick={() => setVisible(!visible)}
            title={visible ? "Hide password" : "Show password"}
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        )}
      </div>
      {strength && (
        <div id={`${id}-strength`}>
          <Strength password={value} />
        </div>
      )}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          <CircleAlert size={12} />
          {error}
        </p>
      )}
    </div>
  );
}
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-layout">
      <aside className="auth-brand">
        <Logo />
        <div className="auth-brand-content">
          <span className="eyebrow">
            <span className="eyebrow-dot" />A WORLD OF MUSIC. YOUR PEOPLE.
          </span>
          <h2>
            Your taste.
            <br />
            Your people.
            <br />
            <span className="text-primary">Your next favorite.</span>
          </h2>
          <p>
            A place for unexpected discoveries, playlists on repeat, and friends who just get it.
          </p>
          <MusicScene interactive={false} />
        </div>
        <p className="text-[10px]">Free access is planned. Made for the love of music.</p>
      </aside>
      <main className="auth-main">
        <div className="auth-mobile-logo">
          <Logo />
        </div>
        <p className="privacy-note">Design preview · Accounts and music are not live yet.</p>
        <div className="auth-form">{children}</div>
        <nav className="auth-footer" aria-label="Account footer">
          <Link to="/info/$page" params={{ page: "privacy" }}>
            Privacy
          </Link>
          <Link to="/info/$page" params={{ page: "terms" }}>
            Terms
          </Link>
          <Link to="/help">Help</Link>
          <Link to="/">Home</Link>
        </nav>
      </main>
    </div>
  );
}
export function AuthPage({
  mode,
  search = {},
}: {
  mode: AuthMode;
  search?: PreviewSearch & { token?: string };
}) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState(search.email ?? "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [age, setAge] = useState(false);
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState(search.state ?? "default");
  const [busy, setBusy] = useState(false);
  const [serverMessage, setServerMessage] = useState("");
  const [changingEmail, setChangingEmail] = useState(false);
  const [countdown, setCountdown] = useState(
    search.state === "locked"
      ? 60
      : mode === "verify" && search.state !== "success" && search.state !== "expired"
        ? 60
        : 0,
  );
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);
  useEffect(() => {
    if (state === "locked" && countdown === 0) setState("default");
  }, [countdown, state]);
  useEffect(() => {
    if (mode !== "verify" || !search.token) return;
    setBusy(true);
    void verifyEmail(search.token)
      .then(() => navigate({ href: destinationAfterAuth(search.returnTo) }))
      .catch(() => setState("expired"))
      .finally(() => setBusy(false));
  }, [mode, navigate, search.returnTo, search.token]);
  const loading = busy || state === "loading";
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;
    let next: Record<string, string> = {};
    if (mode === "signup") next = signupErrors({ username, email, password, age, terms });
    if (mode === "login") {
      if (!email.trim()) next["email"] = "Enter your email or username.";
      if (!password) next["password"] = "Enter your password.";
    }
    if (mode === "forgot" || changingEmail) {
      if (!validEmail(email)) next["email"] = "Enter a valid email address.";
    }
    if (mode === "reset") {
      if (!passwordRules(password).every(Boolean))
        next["password"] = "Your password needs to meet all four rules.";
      if (confirm !== password) next["confirm"] = "Your passwords do not match.";
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerMessage("");
    try {
      if (mode === "signup") {
        await authRequest(
          "register",
          authFormPayload.signup({ username, email, password, age, terms }),
        );
        await navigate({
          to: "/verify-email",
          search: { email, ...(search.returnTo ? { returnTo: search.returnTo } : {}) },
        });
        return;
      }
      if (mode === "login") {
        await authRequest("login", authFormPayload.login(email, password));
        await navigate({ href: destinationAfterAuth(search.returnTo) });
        return;
      }
      if (mode === "forgot") {
        await authRequest("forgot-password", authFormPayload.forgotPassword(email));
        setState("success");
        return;
      }
      if (mode === "reset") {
        if (!search.token) {
          setState("expired");
          return;
        }
        await authRequest("reset-password", authFormPayload.resetPassword(search.token, password));
        setState("success");
        return;
      }
      if (mode === "verify") {
        await authRequest("resend-verification", authFormPayload.resendVerification(email));
        setChangingEmail(false);
        setCountdown(60);
        setState("resent");
      }
    } catch (error) {
      const apiError = error instanceof AuthApiError ? error : null;
      setServerMessage(apiError?.message ?? "Something went wrong. Please try again.");
      if (apiError?.code === "LOCKED") {
        setState("locked");
        setCountdown(apiError?.retryAfterSeconds ?? 900);
      } else if (apiError?.code === "VERIFY_EMAIL") {
        await navigate({
          to: "/verify-email",
          search: { email, ...(search.returnTo ? { returnTo: search.returnTo } : {}) },
        });
      } else if (apiError?.code === "INVALID_LINK") setState("expired");
      else setState("error");
    } finally {
      setBusy(false);
    }
  }
  const errorNotice =
    state === "error"
      ? mode === "login"
        ? serverMessage || "Incorrect email or password. Please try again."
        : serverMessage || "Something went wrong. Please try again."
      : null;
  const titles: Record<AuthMode, string> = {
    signup: "Find your people.",
    login: "Welcome back.",
    forgot: "Forgot your password?",
    reset: "A fresh start.",
    verify: "Check your inbox.",
  };
  const subtitles: Record<AuthMode, string> = {
    signup: "Your next favorite track is waiting. Let’s get you started.",
    login: "Good music. Familiar faces. Pick up where you left off.",
    forgot: "Password recovery is not connected yet. This screen is a design preview.",
    reset: "Choose a new password to keep your account safe.",
    verify: "One last step before your next discovery.",
  };
  if ((mode === "reset" || mode === "verify") && (state === "expired" || state === "invalid"))
    return (
      <AuthLayout>
        <div className="status-symbol" data-kind="error">
          <CircleAlert size={29} />
        </div>
        <h1>This link has expired.</h1>
        <p className="auth-subtitle">
          {mode === "reset"
            ? "Your reset link is no longer valid. Request a new one to try again."
            : "Your verification link is no longer valid. We can send you a fresh one."}
        </p>
        <Button asChild className="w-full">
          <Link
            to={mode === "reset" ? "/forgot-password" : "/verify-email"}
            search={mode === "verify" ? { email: search.email ?? "you@example.com" } : {}}
          >
            Request a new link <ArrowRight />
          </Link>
        </Button>
        <p className="form-bottom">
          <Link to="/login" className="inline-link">
            Back to log in
          </Link>
        </p>
      </AuthLayout>
    );
  if (state === "success")
    return (
      <AuthLayout>
        <div className="status-symbol">
          {mode === "forgot" ? <Mail size={29} /> : <CheckCircle2 size={29} />}
        </div>
        <span className="eyebrow">{mode === "forgot" ? "CHECK YOUR INBOX" : "YOU’RE ALL SET"}</span>
        <h1>
          {mode === "forgot"
            ? "Reset link requested."
            : mode === "reset"
              ? "Password updated."
              : "Email verified."}
        </h1>
        <p className="auth-subtitle">
          {mode === "forgot"
            ? "If an account exists, we have sent a reset link. Check your inbox and spam folder."
            : mode === "reset"
              ? "Your new password is ready. Log in to get back to the music."
              : "Your email is verified. Your next favorite is waiting."}
        </p>
        <Button asChild className="w-full">
          <Link to="/login">
            {mode === "verify" ? "Continue to log in" : "Log in"} <ArrowRight />
          </Link>
        </Button>
        {mode === "forgot" && (
          <p className="form-bottom">
            <Button variant="link" onClick={() => setState("default")}>
              Try another email
            </Button>
          </p>
        )}
      </AuthLayout>
    );
  return (
    <AuthLayout>
      {mode === "forgot" && (
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-muted-foreground mb-6 text-xs min-h-11"
        >
          <ArrowLeft size={15} />
          Back to log in
        </Link>
      )}
      {mode === "verify" && (
        <div className="status-symbol">
          <Mail size={29} />
        </div>
      )}
      <span className="eyebrow">
        {mode === "signup"
          ? "YOUR MUSIC STARTS HERE"
          : mode === "login"
            ? "BACK TO THE GOOD STUFF"
            : mode === "verify"
              ? "VERIFY YOUR EMAIL"
              : "LET’S GET YOU BACK IN"}
      </span>
      <h1>{titles[mode]}</h1>
      <p className="auth-subtitle">{subtitles[mode]}</p>
      {errorNotice && <Alert kind="error">{errorNotice}</Alert>}
      {state === "locked" && (
        <Alert kind="error">
          Too many attempts. For your security, try again in <strong>{countdown}s</strong>.
        </Alert>
      )}
      {state === "empty" && (
        <Alert>Your account is a blank canvas. Start with a little about you.</Alert>
      )}
      {state === "resent" && (
        <Alert kind="success">Preview state: a new verification email would be requested.</Alert>
      )}
      {mode === "verify" && !changingEmail ? (
        <>
          <p className="auth-subtitle">
            We’ve sent a verification link to
            <br />
            <span className="email-display">{email || "you@example.com"}</span>.<br />
            Check your inbox and click the link to continue.
          </p>
          <Button
            className="w-full"
            disabled={countdown > 0 || loading}
            onClick={async () => {
              setBusy(true);
              try {
                await authRequest("resend-verification", authFormPayload.resendVerification(email));
                setCountdown(60);
                setState("resent");
              } catch (error) {
                setServerMessage(error instanceof Error ? error.message : "Something went wrong.");
                setState("error");
              } finally {
                setBusy(false);
              }
            }}
          >
            {loading ? <Loader2 className="animate-spin" /> : <Mail />}
            {countdown > 0 ? `Resend email in ${countdown}s` : "Resend email"}
          </Button>
          <p className="form-bottom">
            Wrong address?{" "}
            <Button variant="link" onClick={() => setChangingEmail(true)}>
              Change email
            </Button>
          </p>
          <p className="privacy-note">Nothing in your inbox? Have a look in spam.</p>
        </>
      ) : (
        <form noValidate onSubmit={submit}>
          {mode === "signup" && (
            <Field
              id="username"
              label="Username"
              value={username}
              onChange={setUsername}
              error={errors["username"]}
              autoComplete="username"
            />
          )}
          {(mode === "signup" || mode === "login" || mode === "forgot" || changingEmail) && (
            <Field
              id={mode === "login" ? "identity" : "email"}
              label={
                mode === "login"
                  ? "Email or username"
                  : changingEmail
                    ? "New email address"
                    : "Email address"
              }
              value={email}
              onChange={setEmail}
              error={errors["email"]}
              type={mode === "login" ? "text" : "email"}
              autoComplete={mode === "login" ? "username" : "email"}
            />
          )}
          {(mode === "signup" || mode === "login" || mode === "reset") && (
            <Field
              id="password"
              label={mode === "reset" ? "New password" : "Password"}
              value={password}
              onChange={setPassword}
              error={errors["password"]}
              password
              strength={mode !== "login"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          )}
          {mode === "reset" && (
            <Field
              id="confirm"
              label="Confirm new password"
              value={confirm}
              onChange={setConfirm}
              error={errors["confirm"]}
              password
              autoComplete="new-password"
            />
          )}
          {mode === "login" && (
            <div className="text-right -mt-2 mb-5">
              <Link
                to="/forgot-password"
                className="inline-link inline-flex items-center text-xs min-h-11"
              >
                Forgot password?
              </Link>
            </div>
          )}
          {mode === "signup" && (
            <div className="mb-5">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={age}
                  onChange={(e) => setAge(e.target.checked)}
                  aria-describedby={errors["age"] ? "age-error" : undefined}
                />
                <span>I am 16 or older</span>
              </label>
              {errors["age"] && (
                <p className="field-error" id="age-error">
                  <CircleAlert size={12} />
                  {errors["age"]}
                </p>
              )}
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={terms}
                  onChange={(e) => setTerms(e.target.checked)}
                  aria-describedby={errors["terms"] ? "terms-error" : undefined}
                />
                <span>
                  I agree to the{" "}
                  <Link to="/info/$page" params={{ page: "terms" }} className="inline-link">
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link to="/info/$page" params={{ page: "privacy" }} className="inline-link">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {errors["terms"] && (
                <p className="field-error" id="terms-error">
                  <CircleAlert size={12} />
                  {errors["terms"]}
                </p>
              )}
            </div>
          )}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={loading || state === "locked"}
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" />
                Please wait…
              </>
            ) : (
              <>
                {mode === "signup"
                  ? "Create account"
                  : mode === "login"
                    ? "Log in"
                    : mode === "forgot"
                      ? "Send reset link"
                      : mode === "reset"
                        ? "Update password"
                        : "Save and resend"}
                <ArrowRight />
              </>
            )}
          </Button>
          {changingEmail && (
            <Button
              variant="ghost"
              className="w-full mt-2"
              onClick={() => setChangingEmail(false)}
              type="button"
            >
              Cancel
            </Button>
          )}
        </form>
      )}
      {(mode === "signup" || mode === "login") && (
        <>
          <p className="form-bottom">
            {mode === "signup" ? "Already have an account?" : "New around here?"}{" "}
            <Link
              to={mode === "signup" ? "/login" : "/signup"}
              search={search.returnTo ? { returnTo: search.returnTo } : {}}
              className="inline-link"
            >
              {mode === "signup" ? "Log in" : "Sign-up preview"}
            </Link>
          </p>
          <p className="privacy-note">
            {mode === "signup" ? (
              <>
                <ShieldCheck size={13} />
                Listening activity is planned to be private by default.
              </>
            ) : (
              <>
                <LockKeyhole size={12} />A little privacy. A lot of music.
              </>
            )}
          </p>
        </>
      )}
    </AuthLayout>
  );
}
