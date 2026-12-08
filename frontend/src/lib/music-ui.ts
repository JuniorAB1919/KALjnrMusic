export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | KALjnr MUSIC` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | KALjnr MUSIC` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
export type PreviewSearch = { state?: string; email?: string; token?: string; returnTo?: string };
export function previewSearch(search: Record<string, unknown>): PreviewSearch {
  return {
    ...(import.meta.env.DEV && typeof search["state"] === "string"
      ? { state: search["state"] }
      : {}),
    ...(typeof search["email"] === "string" ? { email: search["email"] } : {}),
    ...(typeof search["token"] === "string" ? { token: search["token"] } : {}),
    ...(typeof search["returnTo"] === "string" ? { returnTo: search["returnTo"] } : {}),
  };
}
export function passwordRules(password: string) {
  return [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
}
export function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
export function signupErrors(data: {
  username: string;
  email: string;
  password: string;
  age: boolean;
  terms: boolean;
}) {
  const errors: Record<string, string> = {};
  if (!/^[A-Za-z0-9_]{3,20}$/.test(data.username))
    errors["username"] = "Use 3–20 letters, numbers or underscores.";
  if (!validEmail(data.email)) errors["email"] = "Enter a valid email address.";
  if (!passwordRules(data.password).every(Boolean))
    errors["password"] = "Your password needs to meet all four rules.";
  if (!data.age) errors["age"] = "You must be 16 or older to create an account.";
  if (!data.terms) errors["terms"] = "Please accept the Terms and Privacy Policy.";
  return errors;
}
