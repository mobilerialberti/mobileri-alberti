# Mobileri Alberti — Versioni testues Luxury

Ky version statik përmban 7 faqe HTML, 46 modele të katalogut, 62 fotografi nga dosja e dërguar, CSS, JavaScript, katalog JSON dhe konfigurim Vercel. Nuk kërkon instalim ose framework.

## Prova lokale
Shpaketo ZIP-in dhe hap index.html në browser. Për një provë më reale, nga dosja e shpaketuar nis server lokal p.sh. python -m http.server 8000 dhe hap http://localhost:8000.

## Publikim testues në Vercel pa ndryshuar website-in aktual
1. Krijo një branch të ri në repository-n ekzistues, p.sh. luxury-preview, jo main.
2. Në branch-in e ri zëvendëso skedarët e versionit të vjetër me përmbajtjen e këtij ZIP-i në rrënjën e projektit. Mos fshi skedarë të tjerë të nevojshëm nëse repository është ndryshuar.
3. Bëj commit vetëm në branch-in luxury-preview.
4. Në Vercel > Deployments kontrollo Preview Deployment për branch-in e ri. Mos e promovo në Production deri në miratim.
5. Kur të miratohet dizajni, verifiko kodet, fotot, profilet zyrtare sociale, kontaktin dhe hartën.

## Para publikimit zyrtar
Ky version ka noindex në HTML, robots.txt (Disallow: /) dhe X-Robots-Tag në vercel.json, për të shmangur indeksimin e provës. Kur të publikohet faqja zyrtare, hiqi këto bllokime, krijo sitemap.xml me URL-të finale, vendos canonical dhe metadata SEO me domain-in zyrtar, kontrollo Google Search Console dhe ridrejto domain-in e vjetër sipas konfigurimit të miratuar. Mos publiko pa e bërë këtë hap.

Kodet janë gjeneruar sipas emërtimeve të fotografive; materialet, përmasat, disponueshmëria dhe çmimet nuk janë supozuar. Fotografitë janë konvertuar në WebP, pa ndryshim të dizajnit të mobiljeve.
Linket zyrtare të Instagram, Facebook dhe TikTok janë shtuar sipas URL-ve të dërguara nga pronari. Verifikoni hapjen e profileve në browser para publikimit.
