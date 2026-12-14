import { test } from "node:test";
import assert from "node:assert/strict";
import { checkUrl, isPrivateAddress } from "../plugins/site-builder/scripts/lib/url-guard.mjs";
import { guardedLookup } from "../plugins/site-builder/scripts/lib/fetch-page.mjs";

test("public addresses pass, and a bare domain becomes https", () => {
  assert.equal(checkUrl("exemplo.com.br").href, "https://exemplo.com.br/");
  assert.equal(checkUrl("http://exemplo.com/pagina?x=1").href, "http://exemplo.com/pagina?x=1");
  assert.equal(checkUrl("  https://www.exemplo.com  ").hostname, "www.exemplo.com");
  assert.equal(checkUrl("https://8.8.8.8/").hostname, "8.8.8.8");
});

test("other schemes are refused", () => {
  for (const raw of ["file:///etc/passwd", "ftp://exemplo.com/", "javascript:alert(1)", "data:text/html,oi"]) {
    assert.throws(() => checkUrl(raw), /http and https/, raw);
  }
});

test("local names and private IPs are refused", () => {
  const refused = [
    "http://localhost:3000/",
    "http://app.localhost/",
    "http://impressora.local/",
    "http://servidor.internal/",
    "http://127.0.0.1/",
    "http://10.0.0.5/",
    "http://172.16.0.1/",
    "http://192.168.0.1/",
    "http://169.254.169.254/latest/meta-data/",
    "http://100.64.0.1/",
    "http://0.0.0.0/",
    "http://[::1]/",
    "http://[fd00::1]/",
    "http://[fe80::1]/",
    "http://[::ffff:10.0.0.1]/",
    "http://intranet/",
  ];
  for (const raw of refused) assert.throws(() => checkUrl(raw), undefined, raw);
});

test("addresses with a user name or password are refused", () => {
  assert.throws(() => checkUrl("https://usuario:senha@exemplo.com/"), /user name or password/);
});

test("isPrivateAddress covers the edges of each range", () => {
  assert.equal(isPrivateAddress("172.15.255.255"), false);
  assert.equal(isPrivateAddress("172.32.0.0"), false);
  assert.equal(isPrivateAddress("100.63.255.255"), false);
  assert.equal(isPrivateAddress("100.128.0.0"), false);
  assert.equal(isPrivateAddress("2606:4700::1111"), false);
  assert.equal(isPrivateAddress("::ffff:a00:1"), true); // 10.0.0.1 no formato que a classe URL produz
  assert.equal(isPrivateAddress("::ffff:5db8:d822"), false); // 93.184.216.34
  assert.equal(isPrivateAddress("224.0.0.1"), true);
  assert.equal(isPrivateAddress("não é ip"), true);
});

test("the guarded lookup refuses a domain that resolves to a private IP", async () => {
  const fake = (address) => (hostname, options, callback) => callback(null, [{ address, family: 4 }]);
  const resolveWith = (address) =>
    new Promise((resolve) => guardedLookup(fake(address))("site.example", {}, (error, result) => resolve({ error, result })));

  const blocked = await resolveWith("10.1.2.3");
  assert.match(blocked.error.message, /private address/);

  const allowed = await resolveWith("93.184.216.34");
  assert.equal(allowed.error, null);
  assert.equal(allowed.result, "93.184.216.34");
});

test("the guarded lookup refuses when any of several addresses is private", async () => {
  const lookup = (hostname, options, callback) =>
    callback(null, [{ address: "93.184.216.34", family: 4 }, { address: "127.0.0.1", family: 4 }]);
  const outcome = await new Promise((resolve) => guardedLookup(lookup)("site.example", { all: true }, (error) => resolve(error)));
  assert.match(outcome.message, /private address/);
});
