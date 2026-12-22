# Mobileri Alberti — paneli administrativ

## Testimi
Deploy Preview / permalink: hap /admin/. Versioni testues lexon katalogun aktual, ruan draftet dhe fotografitë e optimizuara në IndexedDB në pajisjen e përdoruesit dhe shfaq një parapamje të gjeneruar nga shabllonet ekzistuese. Nuk përdor të dhëna private dhe API refuzon çdo shkrim në kontekst jo-production. Shtimi i kategorisë "Dollapë rrobash" është shembull në formular, jo përmbajtje e publikuar.

## Aktivizimi pas miratimit të pronarit
1. Verifiko që Netlify ka ndërtuar dist/ dhe ka deploy-uar funksionin /api/admin. Mos e bashko me main derisa të jetë miratuar.
2. Te projekti në Netlify > Identity, aktivizo Identity, cakto **Invite only**, fto mobilerialberti21@gmail.com dhe jepi rolin admin. Roli hyn në fuqi pas hyrjes/refresh të radhës. Vetëm kjo adresë me rolin admin lejohet nga API-ja. Fjalëkalimi zgjidhet nga vetë pronari. Nuk ruhet as në repo, as në chat.
3. Krijo një fine-grained GitHub access token vetëm për mobilerialberti/mobileri-alberti, me Contents read/write dhe Metadata read. Përdor afat skadence të përshtatshëm. Vendose vetë si sekret ALBERTI_GITHUB_TOKEN te variablat e Netlify, scope Functions, production only. Mos e vendos në kod ose në chat. Rrotulloje kur skadon. Pa tokenin paneli nuk publikon.
4. Pas deploy-it në production provo hyrjen, draftin në një pajisje, ngarkimin dhe publikimin vetëm me miratimin e pronarit. Kontrollo 401/403 për përdorues anonimë dhe për preview contexts. Auth/credential setup është jashtë testit lokal. 
5. Publicimi gjeneron HTML statik SQ/EN, sitemap dhe catalog.json, dërgon fotografitë e reja të optimizuara WebP dhe krijon një commit GitHub atomik mbi main, pa force-push. Netlify e publikon vetëm pas deploy të suksesshëm. Kontrolle për kode, slugs, URL dhe konflikt versioni mbrojnë katalogun. Ndryshimet e fshehura janë të fshehura nga faqet publike, jo sekrete (repo/catalog-data janë publikë). Katalogu nuk ka çmime.

Draftet janë lokale, nuk sinkronizohen mes pajisjeve. Sugjerimi i emrave EN përdor fjalor lokal për kategori të zakonshme; përshkrimet përkthehen manualisht. Publikimi real kërkon testim pas konfigurimit. Netlify Blobs përdoret për skedarët e përkohshëm të ngarkuar nga admini i autentikuar; hapësira nuk ka TTL automatik, organizo pastrim periodik nëse katalogu rritet. Mos përdor kredenciale në preview. 
