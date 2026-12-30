# Script — How DNS works (13 screens, depth 1)

Visual thesis: questions and referrals between boxes (servers). Teal = entities (servers, names);
amber = what is happening now (message in transit, item in focus); green/red only in feedback.
Single case: padaria.com.br → 203.0.113.42 (documentation IP), authoritative server ns1.padaria.com.br,
TTL of the number 300 s (5 min), TTL of the referral to the authoritative server 3600 s (1 h).

| screen | kind | step | step voice (≤ 22 words) | what appears / changes |
|---|---|---|---|---|
| 1 opening | opening | type | You type a name and press Enter. In less than a second, the page appears. | the address bar types padaria.com.br; the site's page appears on the right |
| 1 | opening | question | But, between Enter and the page, the computer has to find something out. | an amber "?" appears between the two and pulses |
| 2 dig | mock | type | The dig command asks the same thing the browser asks: who is padaria.com.br? | the terminal types `dig padaria.com.br +noall +answer` |
| 2 | mock | answer | The answer is not a page: it is a number, 203.0.113.42. | line `padaria.com.br. 300 IN A 203.0.113.42`, highlighted |
| 3 ip | explain | number | That number is the address of the server where the site is stored. | split: sentence with the term "IP address"; server with the tag 203.0.113.42 |
| 3 | explain | name | Names are for people; the network only knows how to deliver to numbers. | the name padaria.com.br appears linked to the number by "=" |
| 4 dns | explain | list | Think of a contact list: the name on one side, the number on the other. | split: term "DNS"; list with 3 rows, padaria in focus |
| 4 | explain | split | Where the comparison stops: there is no single list. It is split among many servers. | the rows separate into 3 distant cards |
| 5 tree | diagram | read | Read the name from right to left: br, then com, then padaria. | padaria · com · br separated, arrow from right to left |
| 5 | diagram | tree | At the top is the root. Below it, br; then com.br; then the site. | the tree grows: root → br → com.br → padaria.com.br (+ grey siblings) |
| 5 | diagram | delegate | No level knows everything: it only knows who looks after each name right below it. | path in amber; "refers to" labels on the edges |
| 6 roles | explain | resolver | Your computer hands it the question and waits. It usually belongs to your internet provider. | term "resolver"; resolver box in focus |
| 6 | explain | authoritative | The one for padaria.com.br is called ns1.padaria.com.br. That is where the number is written down. | term "authoritative server"; authoritative box in focus |
| 7 search | diagram | start | Picture a resolver that was just switched on, with nothing stored. It starts at the top of the tree. | You, Resolver, Root, .br, Authoritative enter |
| 7 | diagram | question | The browser asks the resolver: what is the number of padaria.com.br? | amber dot You → Resolver |
| 7 | diagram | root | The root does not know the number, but it points the way: ask the .br servers. | dot goes to the Root and back; note "refers to .br" |
| 7 | diagram | br | The .br servers do not know either, but they say who does: the site's authoritative server. | goes to .br and back; note "refers to ns1" |
| 7 | diagram | authoritative | The authoritative server answers with the official number: 203.0.113.42. | goes to the Authoritative and back; note "203.0.113.42" |
| 7 | diagram | deliver | The resolver hands over the number. It took 3 questions; now the browser can call the site. | dot returns to You with the number; counter "3 questions" |
| 8 trace | mock | type | With +trace, dig repeats the search from the top. First, it lists the root servers. | types `dig +trace padaria.com.br`; NS lines of the root (a…m) |
| 8 | mock | root | The root referred it to the .br servers. The last line says who answered. | NS a.dns.br / b.dns.br + Received … (b.root-servers.net) highlighted |
| 8 | mock | br | The .br servers referred it to ns1.padaria.com.br, the site's authoritative server. | NS ns1.padaria.com.br + Received … (a.dns.br) |
| 8 | mock | answer | And the authoritative server answered with the number. It is the same chain as in the drawing. | A 203.0.113.42 highlighted + Received … (ns1.padaria.com.br) |
| 9 predict | practice | question/answer | (kit) | "The resolver asks the root for the number of loja.com.br. What does the root answer?" — right: refers to .br |
| 10 cache | diagram | stored | The resolver keeps each answer for its TTL, a time chosen by the owner of the name. | term "TTL"; memory card: number (5 min) and authoritative (1 h) |
| 10 | diagram | neighbor | (derived) <5 min: answers at once, 0 questions; ≥5 min: the number expired, 1 question to the authoritative server | control "minutes later" 0–15; the dot goes and returns according to the model |
| 11 ttl | practice | (kit) | — | neighbor 3 min later, TTL 300 s → 0 questions |
| 12 error | practice | (kit + mock) | — | error page with DNS_PROBE_FINISHED_NXDOMAIN for padaira.com.br; right: .br said it does not exist |
| 13 summary | summary | cards | The next time a site opens, you know what happened before. | 3 cards |

## Script checks
- Terms and where they are defined: IP address (3), DNS (4), root (5, label in the drawing), resolver and authoritative (6), TTL (10), NXDOMAIN (12, in the hint). None appears before.
- "Refers" is a common word; the drawing shows the referral as a note on the server.
- Kinds: opening, mock, explain, explain, diagram, explain, diagram, mock, practice, diagram, practice, practice, summary — never 3 equal in a row.
- Simplifications: freshly started resolver (7, said in the sentence); 10 shows that different TTLs let the resolver skip the root and .br (faithful to reality).
- Mocks: dig output in the format of a real run (BIND 9.10.6); fictitious names; "simulation" badge.
