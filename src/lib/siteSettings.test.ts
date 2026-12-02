import { describe, it, expect } from "vitest";
import { cleanMediaUrl, relativizeStorageUrl } from "./siteSettings";

describe("cleanMediaUrl", () => {
  it("keeps https and site-relative links (trimmed)", () => {
    expect(cleanMediaUrl(" https://example.com/a.mp4 ")).toBe("https://example.com/a.mp4");
    expect(cleanMediaUrl("/storage/v1/object/public/media/a.mp4")).toBe("/storage/v1/object/public/media/a.mp4");
  });

  it("rejects dangerous or odd values", () => {
    expect(cleanMediaUrl("javascript:alert(1)")).toBeUndefined();
    expect(cleanMediaUrl("data:video/mp4;base64,AAAA")).toBeUndefined();
    expect(cleanMediaUrl("//evil.example/a.mp4")).toBeUndefined();
    expect(cleanMediaUrl("a.mp4")).toBeUndefined();
    expect(cleanMediaUrl("")).toBeUndefined();
    expect(cleanMediaUrl(42)).toBeUndefined();
  });
});

describe("relativizeStorageUrl", () => {
  const origin = "https://tourism.od.gov.ua";
  it("strips our own origin from storage links", () => {
    expect(relativizeStorageUrl("https://tourism.od.gov.ua/storage/v1/object/public/media/a.mp4", origin)).toBe("/storage/v1/object/public/media/a.mp4");
  });
  it("leaves other hosts, other paths and relative links alone", () => {
    expect(relativizeStorageUrl("https://cdn.example.com/storage/v1/a.mp4", origin)).toBe("https://cdn.example.com/storage/v1/a.mp4");
    expect(relativizeStorageUrl("https://tourism.od.gov.ua/assets/a.mp4", origin)).toBe("https://tourism.od.gov.ua/assets/a.mp4");
    expect(relativizeStorageUrl("/storage/v1/a.mp4", origin)).toBe("/storage/v1/a.mp4");
  });
});
