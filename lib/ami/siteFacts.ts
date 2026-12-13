export const AMI_FACTS = {
  founder: {
    name: "Aman",
    location: "Shimla, Himachal Pradesh",
    role: "founder of Aman Digital Solutions",
  },

  company: {
    started: "2025",
    work: "Our work spans businesses in India and Australia.",
    summary:
      "Aman Digital Solutions is a founder-led web development and digital solutions studio based in Shimla, Himachal Pradesh, serving businesses across Himachal Pradesh and India and taking remote projects for international clients.",
  },

  ami: "I'm AMI, the AI assistant on the Aman Digital Solutions website. I can explain services, pricing, projects, offers and policies. Final quotes and commitments always come from Aman personally.",

  links: {
    about: "/about",
    terms: "/terms",
    privacy: "/privacy",
  },
};

export function factsForPrompt(): string {
  const f = AMI_FACTS;

  return [
    `FOUNDER: ${f.founder.name}, ${f.founder.role}, based in ${f.founder.location}. Skills: ${f.founder.skills.join(", ")}. Mention hobbies (${f.founder.hobbies.join(", ")}) only if asked personally.`,
    `COMPANY: ${f.company.summary} Started in ${f.company.started}. ${f.company.work} Never state a number of completed projects.`,
    `ABOUT AMI: ${f.ami} Never claim ADS has no AI chatbot; AMI itself is one. ADS can also integrate AI features into client projects.`,
    `APP DEVELOPMENT: Aman also takes app projects, but it is not a listed service. Scope is discussed directly with Aman.`,
    `PAYMENT: ${f.terms.payment}`,
    `REVISIONS: ${f.terms.revisions}`,
    `REFUND/CANCELLATION: ${f.terms.refund}`,
    `OWNERSHIP: ${f.terms.ownership}`,
    `PRIVACY: ${f.privacy}`,
    `LINKS: Terms /terms, Privacy /privacy, About /about, Reviews /reviews, Gallery /gallery, Blog /blog, FAQ /faq, Contact /contact, Pricing /pricing.`,
  ].join("\n");
}
