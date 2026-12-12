# Makro

Android aplikacija za praćenje prehrane, napravljena po uzoru na MacroFactor.

- **Dnevnik hrane**: obroci, ugrađena baza osnovnih namirnica, pretraga proizvoda iz trgovina (Open Food Facts), brzi unos, vlastite namirnice i recepti, kopiranje prethodnog dana.
- **Skener barkoda** koji pamti: svaki pronađeni ili ručno upisani proizvod sprema se na mobitel i poslije se prepoznaje i bez interneta.
- **AI unos** (vlastiti API ključ: Google Gemini besplatno ili Claude): fotografija obroka, opis obroka riječima i čitanje deklaracija.
- **Ručni unos**: popis namirnica s gramima. Namirnice iz baze računaju se odmah, a za ostale AI daje vrijednosti na 100 g i množi ih tvojim gramima.
- **Brza pića**: gumbi + i − za pića koja često piješ (zadano Hidra ISO, Coca-Cola Zero i pivo; popis se može urediti) te zaseban dio za vodu s dnevnim ciljem.
- **Nutrijenti**: kalorije, proteini, ugljikohidrati, šećeri, masti, zasićene masti, vlakna i sol.
- **Trend težine**: dnevna vaganja izglađena u trend.
- **Prilagodljiva potrošnja (TDEE)**: procjena koliko stvarno trošiš, izračunata iz unosa hrane i promjene težine.
- **Tjedni check-in**: novi ciljevi za kalorije i makronutrijente prema odabranom cilju i tempu, ili ručni program.
- **Trendovi**: grafovi potrošnje, težine i unosa te tjedni pregled.
- **Podaci ostaju na mobitelu**: izvoz i uvoz sigurnosne kopije (JSON) i izvoz dnevnika u CSV.

## Instalacija

1. Na mobitelu otvori stranicu **Releases** ovog repozitorija i skini `Makro.apk`
   (izravna poveznica: `https://github.com/<korisnik>/<repozitorij>/releases/latest/download/Makro.apk`).
2. Otvori preuzetu datoteku. Android će tražiti dopuštenje za instalaciju iz nepoznatih izvora za preglednik: dopusti.
3. Ako Play Protect upozori na nepoznatu aplikaciju, odaberi **Ipak instaliraj** (aplikacija nije s Play Storea pa je Google ne poznaje).

## AI ključ

U aplikaciji: Više → AI analiza hrane.
- **Google Gemini (besplatno)**: ključ na https://aistudio.google.com/apikey. Google podatke iz besplatne razine može koristiti za poboljšanje svojih proizvoda.
- **Claude**: ključ na https://platform.claude.com (plaća se po korištenju, otprilike 0,1 do 1 cent po fotografiji).

Ključ ostaje samo na mobitelu i ne ulazi u sigurnosnu kopiju.

## Nova verzija

Svaki push na granu `main` pokreće GitHub Actions koji izgradi novi APK i objavi ga u Releases.
APK je uvijek potpisan istim ključem (`app/makro-release.jks`), pa se nova verzija instalira preko stare i podaci ostaju.
Ne briši aplikaciju prije nadogradnje: brisanjem se brišu i podaci (osim ako imaš sigurnosnu kopiju).

## Struktura

- `app/src/main/assets/www/`: cijelo sučelje (HTML, CSS, JavaScript)
  - `algo.js`: trend težine, procjena potrošnje i izračun ciljeva
  - `foods.js`: ugrađena baza namirnica
  - `app.js`: aplikacija
- `app/src/main/java/hr/makro/app/MainActivity.java`: Android omotač (WebView, skener barkoda, spremanje datoteka)

Sučelje se može isprobati i u pregledniku: posluži mapu `www` (npr. `python3 -m http.server`) i otvori `index.html`.

## Napomene

- Ključ za potpis je u repozitoriju radi jednostavnosti. Za osobnu aplikaciju koja se ne objavljuje na Play Storeu to je u redu.
- Vrijednosti u ugrađenoj bazi su približne. Za proizvode iz trgovine koristi pretragu ili barkod.
- Podaci o proizvodima: [Open Food Facts](https://world.openfoodfacts.org), licenca ODbL.
