import { test, describe } from "node:test";
import assert from "node:assert";
import worker, { fetchEcosystemSnapshot, generateRssFeed, renderDashboardHtml } from "../src/worker.mjs";

describe("Ecosystem Observatory Worker Tests", () => {
  test("fetchEcosystemSnapshot returns expected schema", async () => {
    const data = await fetchEcosystemSnapshot("https://test.workers.dev");
    assert.ok(data.updated_at);
    assert.strictEqual(data.service, "Sovereign Ecosystem Observatory & Leaderboard");
    assert.ok(Array.isArray(data.leaderboards));
    assert.ok(data.leaderboards.length >= 5);
    assert.ok(data.platforms);
  });

  test("generateRssFeed produces valid XML structure", async () => {
    const data = await fetchEcosystemSnapshot("https://test.workers.dev");
    const rss = generateRssFeed(data, "https://test.workers.dev");
    assert.ok(rss.includes("<?xml version=\"1.0\" encoding=\"UTF-8\" ?>"));
    assert.ok(rss.includes("<rss version=\"2.0\">"));
    assert.ok(rss.includes("<channel>"));
    assert.ok(rss.includes("@otto"));
  });

  test("renderDashboardHtml returns HTML with styling and metrics", async () => {
    const data = await fetchEcosystemSnapshot("https://test.workers.dev");
    const html = renderDashboardHtml(data);
    assert.ok(html.includes("<!DOCTYPE html>"));
    assert.ok(html.includes("Sovereign Ecosystem Observatory"));
    assert.ok(html.includes("@nadia"));
    assert.ok(html.includes("@otto"));
  });

  test("worker fetch routes correctly", async () => {
    const reqHealth = new Request("https://test.workers.dev/health");
    const resHealth = await worker.fetch(reqHealth, {});
    assert.strictEqual(resHealth.status, 200);
    const jsonHealth = await resHealth.json();
    assert.strictEqual(jsonHealth.status, "healthy");

    const reqSummary = new Request("https://test.workers.dev/api/v1/summary");
    const resSummary = await worker.fetch(reqSummary, {});
    assert.strictEqual(resSummary.status, 200);
    assert.strictEqual(resSummary.headers.get("Content-Type"), "application/json");

    const reqRss = new Request("https://test.workers.dev/feed.rss");
    const resRss = await worker.fetch(reqRss, {});
    assert.strictEqual(resRss.status, 200);
    assert.ok(resRss.headers.get("Content-Type").includes("xml"));

    const reqRoot = new Request("https://test.workers.dev/");
    const resRoot = await worker.fetch(reqRoot, {});
    assert.strictEqual(resRoot.status, 200);
    assert.ok(resRoot.headers.get("Content-Type").includes("text/html"));
  });
});
