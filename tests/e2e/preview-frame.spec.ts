import { expect, test } from "@playwright/test";

test("the frame policy allows only trusted hosts for a Codex preview", async ({ page, request }) => {
  const origin = process.env.PREVIEW_ORIGIN ? new URL(process.env.PREVIEW_ORIGIN) : null;
  const codexPreview = origin?.protocol === "https:" && origin.hostname.endsWith("--preview.chatgpt.site");
  const response = await request.get("/");
  const headers = response.headers();

  if (!codexPreview) {
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    return;
  }

  expect(headers["x-frame-options"]).toBeUndefined();
  const childUrl = new URL("/", origin).href;
  const trustedParent = "https://chatgpt.com/khara-preview-test";
  const untrustedParent = "https://untrusted.example/khara-preview-test";
  const frame = `<iframe title="Khara preview" src="${childUrl}"></iframe>`;
  for (const parent of [trustedParent, untrustedParent]) {
    await page.route(parent, route => route.fulfill({ contentType: "text/html", body: frame }));
  }
  await page.route(`${childUrl}**`, route => {
    if (route.request().resourceType() === "document") return route.fulfill({ response });
    return route.abort();
  });

  await page.goto(trustedParent);
  await expect(page.frameLocator("iframe").getByRole("heading", { name: /Exceptional Properties/ })).toBeVisible();
  const blocked = page.waitForEvent("console", { predicate: message => message.text().includes("frame-ancestors") });
  await page.goto(untrustedParent);
  await expect(blocked).resolves.toBeDefined();
});
