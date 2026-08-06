# THE LAST WEBSITE — dokument kreatywny

> Wersja robocza. Jedno źródło prawdy dla mnie, Klary i reszty.
> Ma służyć budowie, nie ją zastępować.

---

## Logline

Wchodzisz na ostatnią stronę umierającego internetu. Ona zaczyna się
rozpadać na Twoich oczach — a im głębiej drążysz *dlaczego*, tym bardziej
sam stajesz się częścią tego, co ją niszczy.

## Rdzeń (jedno zdanie, do którego wszystko wraca)

**Żeby coś ocalić na zawsze, trzeba to pochłonąć. Ratunek i zniknięcie
to ta sama czynność.**

Obcy język w kodzie to nie potwór — to technologia pamięci. Archiwizuje
bezstratnie i wiecznie, ale nie *kopiuje* — *zabiera*. Zapisać = utracić.
Dlatego strona się sypie: to nie awaria, to archiwizacja w toku. Cisza
nie jest śmiercią — to wszystko, co już zostało ocalone.

## Historia

**E. V. Sterling** — ostatni archiwista gasnącej sieci (ten sam podpis, co
pod „The Cartography of Silence"). Znalazł obcy runtime i chciał ocalić
wszystko: aparat, pamiętnik, rodzinę na plaży, kamień, zegarek. Każda rzecz,
którą ratował, znikała z jego świata i lądowała w galerii. Potem język
zaczął pisać się sam i dokończył archiwum — łącznie z samym Sterlingiem.

## Dwa głosy (kluczowe rozróżnienie)

- **Deweloper — głośny.** Umierający człowiek. Wrzaski na wejściu
  (OTWÓRZ / PRZECZYTAJ / PRZEŻYJ), komentarze przy kodzie. Ostatni ludzki
  sygnał, zanim zostanie wpisem.
- **Istota — cicha.** Nie krzyczy. *Kasuje.* Zabiera litery, gasi mapę,
  wymazuje. Porozumiewa się przez nieobecność.

Napięcie między nimi = serce klimatu. Cisza JEST językiem.

---

## Struktura

**PROLOG — petarda (~15 s, zero interakcji).**
Idealna strona → gwałtowny rozpad (tytuł w żar, kartki lecą) → flash
OTWÓRZ / PRZECZYTAJ / PRZEŻYJ → cichy beat istoty (kasujące się zdanie) →
wezwanie: *wejdź do galerii.* Zadanie: złapać znudzonego sędziego w 8 sekund.

**CHAPTER 1 — pierwszy dotyk (pierwsza zagadka).**
Galeria, portrety drżą. Klik → portret spada → za nim fragment obcego kodu
+ angielski komentarz Sterlinga (Rosetta). Odczyt szyfrem. Zagadka ŁATWA —
uczy mechaniki. Nagroda: wiadomość niby-ratunkowa. Ziarno: czemu ratownik
pisze ich językiem?

**CHAPTER 2 — nie jesteś pierwszy (bonus).**
„Utracone rzeczy" i bylines = poprzedni odwiedzający. Zagadka trudniejsza,
używa klucza z Ch1. Wniosek gracza: *to działo się wiele razy. Jestem następny.*

**CHAPTER 3 — rachunek (prawda + pętla).**
Odsłona, nie zagadka: każdy „odczytany" fragment był kawałkiem, który gracz
*dołożył*. Pojawia się nowy rekord — jego. Ostatni obraz: kolejny gość
ładuje idealną stronę i dostaje OTWÓRZ / PRZECZYTAJ / PRZEŻYJ. Pętla się
zatrzaskuje — gracz jest nowym deweloperem.

---

## Szyfr

- Każdy glif = jedna litera, zawsze ta sama. Spójny, konsekwentny.
- Odnogi na „kręgosłupie" kodują pozycję litery — system DA SIĘ złamać bez
  komentarzy (nagroda za drążenie).
- Angielskie komentarze Sterlinga = kamień z Rosetty (zaczep + odkrywalność).
- Komentarze z czasem gniją — angielski zjadany przez glify (język się rozprzestrzenia).

## Estetyka

Ciemna, kinowa, premium. Wysoko-kontrastowy serif (Didone/Playfair), srebrny
tytuł rozsypujący się w żar. Galeria utraconych rzeczy z etykietami .DAT.
Nawigacja: [ARCHIVE] [MEMORY] [TRACES] [FINALITY]. Pasek „SEARCH for a name
or memory". Rozpad = dezintegracja w cząstki, NIE topnienie.

## Architektura (tech)

- **Vanilla JS + Canvas** (rozpad, cząstki, żar, drag). Bez frameworka.
- Opcjonalnie **GSAP** (choreografia sekwencji), **Matter.js** (prawdziwy drag/fizyka).
- **Router scen** + obiekt `GAME` (jedno źródło stanu).
- **Silnik oddzielony od treści.** Rozdział = wpis-obiekt (`enter` / `solved` →
  `unlock(next)`). Nowy chapter = nowe dane, nie przebudowa.
- Hosting + link: Replit. Kod: repo na GitHub.

---

## Zasady projektowe (ściąga)

- **Kontrast rządzi wszystkim.** Spokój → cios. Rozpad boli, bo strona była idealna.
- **Pierwsze 8 sekund to cały konkurs.** Sędzia da ~2 min. Gęstość > długość.
- **Odkrywalność przez rozkazy.** Strona sama mówi „idź do galerii" — gracz nie zgaduje.
- **Prawdę gracz składa sam.** Nigdy nie mów. Każ mu ZROBIĆ, potem pokaż, co zrobił (horror z opóźnionym zapłonem).
- **5 min dopięte > 30 min rozgrzebane.** Skończony przelot wygrywa.

## Kolejność budowy (na 6 dni)

1. **PROLOG** — sklejony w jedną sekwencję (najmocniejszy kawałek, samodzielne „wow").
2. **CHAPTER 1** — jedna prawdziwa zagadka (klik → spada → kod → odczyt).
3. **DOMKNIĘCIE + PĘTLA** — cios na końcu dla każdego.
4. **CHAPTER 2** — tylko jeśli zostanie czas. Bonus, nie fundament.
5. Jeden dzień zarezerwowany na **wideo** (osobna kategoria konkursowa).
