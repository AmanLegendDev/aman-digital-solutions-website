import assert from "node:assert/strict";
import test from "node:test";

import { factsForPrompt } from "../../lib/ami/siteFacts";
import {
  getOrganizationSchema,
  getProfessionalServiceSchema,
} from "../../lib/seo/schema";

test("AMI business facts do not include an unverified completed-project total", () => {
  const prompt = factsForPrompt();

  assert.doesNotMatch(prompt, /\b20\+\s+projects\b/i);
  assert.match(prompt, /Do not state a total number of completed projects/i);
  assert.match(prompt, /current published CMS records/i);
});

test("AMI sends visitors to canonical policy pages instead of duplicating policy text", () => {
  const prompt = factsForPrompt();

  assert.match(prompt, /Terms of Service at \/terms/);
  assert.match(prompt, /Privacy Policy at \/privacy/);
  assert.match(prompt, /Do not promise absolute security/i);
});

test("organization schema does not claim worldwide service coverage", () => {
  const schema = getOrganizationSchema();

  assert.equal(Object.hasOwn(schema, "areaServed"), false);
});

test("professional service schema lists the confirmed core service areas", () => {
  const schema = getProfessionalServiceSchema() as {
    areaServed?: Array<{
      "@type": string;
      name: string;
    }>;
  };

  assert.deepEqual(schema.areaServed, [
    {
      "@type": "AdministrativeArea",
      name: "Himachal Pradesh",
    },
    {
      "@type": "Country",
      name: "India",
    },
  ]);
});
