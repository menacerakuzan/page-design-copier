import { describe, it, expect } from "vitest";
import { pickHeroClip } from "./useHeroClip";

describe("pickHeroClip", () => {
  it("falls back to the built-in clip when the admin set is empty", () => {
    const normal = pickHeroClip({}, "normal", true);
    expect(normal.src).toBeTruthy();
    expect(normal.filter).toBeTruthy(); // the built-in normal video keeps its CSS grade

    const winter = pickHeroClip(undefined, "winter", false);
    expect(winter.src).toBeTruthy();
    expect(winter.filter).toBeUndefined();
    expect(winter.src).not.toBe(pickHeroClip(undefined, "winter", true).src); // separate phone file
  });

  it("uses the admin clip without a CSS filter", () => {
    const set = { video: "/v.mp4", poster: "/p.jpg", videoMobile: "/vm.mp4", posterMobile: "/pm.jpg" };
    expect(pickHeroClip(set, "winter", true)).toEqual({ src: "/v.mp4", poster: "/p.jpg" });
    expect(pickHeroClip(set, "normal", false)).toEqual({ src: "/vm.mp4", poster: "/pm.jpg" });
  });

  it("phone falls back to the desktop admin clip, never to the built-in one", () => {
    expect(pickHeroClip({ video: "/v.mp4", poster: "/p.jpg" }, "normal", false)).toEqual({ src: "/v.mp4", poster: "/p.jpg" });
  });

  it("ignores a set without a desktop video", () => {
    const r = pickHeroClip({ videoMobile: "/vm.mp4" }, "normal", false);
    expect(r.src).not.toBe("/vm.mp4");
  });
});
