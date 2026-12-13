// Starter wording only. Have a lawyer review these before launch and set VITE_CONTACT_EMAIL.
export const CONTACT = import.meta.env.VITE_CONTACT_EMAIL || "contact@example.com";
export const LEGAL = {
  About: "StreamNova is a sports hub: live scores, fixtures and links to watch matches from licensed sources, with a Data Saver mode to use less mobile data.",
  Terms: "By using StreamNova you agree to use it for personal, non-commercial viewing only. Streams shown here are provided by licensed sources and may be limited to certain countries. You must not copy, record or redistribute them. We may suspend accounts that break these terms or the law.",
  Privacy: "We store your email address and a securely hashed password to run your account, and your Data Saver choice on your device. We do not sell your data. You can ask us to delete your account at any time through the contact address.",
  Contact: `Questions or support: ${CONTACT}`,
  "Report content": `If you believe something on StreamNova infringes your rights, email ${CONTACT} with the page, what is infringing, and proof you are the rights owner. We remove infringing content promptly.`,
};
