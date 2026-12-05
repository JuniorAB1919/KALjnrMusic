import { describe, expect, it } from "vitest";
import { signupErrors, passwordRules, validEmail } from "@/lib/music-ui";
const valid = {
  username: "alex_music",
  email: "alex@example.com",
  password: "Musicfan1!",
  age: true,
  terms: true,
};
describe("Account form rules", () => {
  it("requires confirmation that the person is 16 or older", () => {
    expect(signupErrors({ ...valid, age: false })["age"]).toBe(
      "You must be 16 or older to create an account.",
    );
    expect(signupErrors(valid)["age"]).toBeUndefined();
  });
  it("requires acceptance of both Terms and Privacy Policy", () => {
    expect(signupErrors({ ...valid, terms: false })["terms"]).toBe(
      "Please accept the Terms and Privacy Policy.",
    );
    expect(signupErrors(valid)["terms"]).toBeUndefined();
  });
  it("rejects an invalid email and accepts a complete address", () => {
    expect(validEmail("alex@")).toBe(false);
    expect(validEmail("alex@example.com")).toBe(true);
  });
  it("validates all four password requirements separately", () => {
    expect(passwordRules("Short")).toEqual([false, true, false, false]);
    expect(passwordRules("musicfan")).toEqual([true, false, false, false]);
    expect(passwordRules("Musicfan1!")).toEqual([true, true, true, true]);
  });
  it("accepts a complete valid sign-up and rejects a blank form", () => {
    expect(signupErrors(valid)).toEqual({});
    expect(
      Object.keys(
        signupErrors({ username: "", email: "", password: "", age: false, terms: false }),
      ),
    ).toHaveLength(5);
  });
});
