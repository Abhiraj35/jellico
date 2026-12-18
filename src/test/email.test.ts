import { describe, expect, it } from "vitest";

import { CONTACT_EMAIL } from "@/components/jellico/content";
import { emailLink } from "@/components/jellico/email";

describe("the closing email invitation", () => {
  it("addresses the contact and includes the requested job", () => {
    const link = emailLink("an accountant");
    expect(link.startsWith(`mailto:${CONTACT_EMAIL}?subject=I%20want%20a%20Jellico&body=`)).toBe(true);
    expect(decodeURIComponent(link)).toContain("Mine should be an accountant.");
  });

  it("keeps line breaks and special characters intact for the email app", () => {
    const link = emailLink("a research & writing assistant");
    expect(decodeURIComponent(link)).toContain("Hi! I saw Jellico and I want one.\r\n\r\n");
    expect(decodeURIComponent(link)).toContain("Mine should be a research & writing assistant.");
  });
});
