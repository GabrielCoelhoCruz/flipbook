# Brief — Lesson: how DNS works (en + pt-BR, depth 1)

## Central outcome (observable)
Given a name such as `padaria.com.br`, the learner explains in order who asks whom
(browser → resolver → root → .br servers → the site's authoritative server → and back)
and predicts the consequence of two variations: an answer already stored (cache/TTL) and a name that does not exist (NXDOMAIN).

| Field | Value |
|---|---|
| Situation | Typing an address in the browser and the site opening (or not) |
| Evidence | 3 practices: what the root answers; how many questions with a valid cache; where the search stopped in an error |
| Conditions | Nothing to consult; everything was shown before |
| Limit (outside) | DNSSEC, IPv6/AAAA, CNAME, DoH/DoT, system/browser cache in detail, anycast, the HTTP/TLS connection after the IP |
| Prerequisite | Knowing how to use a browser. Nothing technical. |

## Dependency map
IP address → DNS (name → number) → names in a tree (root, .br, com.br) → roles (resolver, authoritative)
→ step-by-step search (referrals) → cache and TTL → failure (NXDOMAIN)

## Depth
1, 13 screens: "how DNS works" needs one mechanism, the search for the number. The cache and the wrong name are its variation and its failure.
Left for a next lesson: DNSSEC and encrypted DNS.

## Central case (synthetic, coherent)
- Name: `padaria.com.br` (fictitious; *padaria* is Portuguese for bakery). IP: `203.0.113.42` (documentation block of RFC 5737, TEST-NET-3).
- Fictitious authoritative server: `ns1.padaria.com.br`. TTL of the answer: 300 s (5 min).
- Real chain checked with `dig +trace` (BIND 9.10.6, macOS, 2026-10-20) on registro.br and www.uol.com.br:
  root (a–m.root-servers.net) → .br servers (a–f.dns.br, which also answer for com.br) → the site's NS → A.
- Wrong name `padaira.com.br`: a real dig on a nonexistent .com.br name returned `status: NXDOMAIN` with the SOA of com.br at a.dns.br.
- Chromium: the error page code `DNS_PROBE_FINISHED_NXDOMAIN` exists in components/error_page/common/localized_error.cc.

## Declared simplifications
- The resolver starts "from zero" in the first search (in practice it already keeps the root and .br in cache).
- One question per level; redundant servers left out.
- The browser and the system also have caches of their own: mentioned as "your computer stores it too", without detail.

## Glossary
| term | en | pt-BR | same in all? |
|---|---|---|---|
| resolver | resolver | resolvedor | no |
| authoritative | authoritative server | servidor autoritativo | no |
| root | root | raiz | no |
| referral | refers to | indica | no |
| IP address | IP address | endereço IP | no |
| DNS, TTL, NXDOMAIN, cache, dig, domain names | – | – | yes |
