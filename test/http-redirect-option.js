/* global Response */
import {
  describe, it, expect, afterEach, vi
} from "vitest";
import { ClientCredentials } from "../index.js";

const config = {
  client: { id: "the client id", secret: "the client secret" },
  auth: { tokenHost: "https://authorization-server.org" },
};

describe("http.redirect", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is passed to fetch, so a redirect comes back instead of being followed", async () => {
    const fetchSpy = vi.fn(async () => new Response("", {
      status: 307,
      headers: { location: "https://elsewhere.example/token" },
    }));
    vi.stubGlobal("fetch", fetchSpy);

    const error = await new ClientCredentials(config)
      .getToken({}, { redirect: "manual", headers: { "x-proxy-token": "t" } })
      .catch((e) => e);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][1]).toMatchObject({ redirect: "manual" });
    expect(error.message).toMatch(/^Failed to create access token: 307/);
  });

  it("is left out when not set, as before", async () => {
    const fetchSpy = vi.fn(async () => new Response(
      JSON.stringify({ access_token: "a", token_type: "bearer" }),
      { status: 200, headers: { "content-type": "application/json" } },
    ));
    vi.stubGlobal("fetch", fetchSpy);

    await new ClientCredentials(config).getToken({});

    expect(fetchSpy.mock.calls[0][1]).not.toHaveProperty("redirect");
  });
});
