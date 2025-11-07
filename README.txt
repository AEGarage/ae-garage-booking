
# AE GARAGE – Prototyp rezerwacji (statyczny)

Ten folder zawiera **działający prototyp frontendu** z widżetem rezerwacji dla AE GARAGE.
Nie wymaga backendu – generuje terminy po stronie przeglądarki (na podstawie `config.json`).

## Pliki
- `index.html` – strona rezerwacji (otwórz w przeglądarce)
- `styles.css` – style
- `app.js` – logika prototypu (generowanie slotów, walidacja formularza)
- `config.json` – konfiguracja firmy, godzin pracy, usług
- `public/logo.jpg` – logo

## Jak przetestować lokalnie
1. Pobierz folder na dysk.
2. Otwórz `index.html` w przeglądarce albo uruchom prosty serwer HTTP (np. `python3 -m http.server 8080`) i wejdź na `http://localhost:8080/`.

## Wdrożenie (Vercel/Netlify)
- Możesz wrzucić te pliki jako statyczną stronę na **Vercel** lub **Netlify** (drag&drop).
- Docelowo podmienimy frontend na aplikację **Next.js** pod API i bazę (Supabase).

## Co dalej
- Zbierzemy finalną listę usług, czasy, ceny, zasoby i sezonowość.
- Podłączymy backend (API), płatności (Stripe/Blik), e-mail i SMS.
- Dodamy panel administratora `/admin` (filtry, eksport CSV, statusy).

> Uwaga: To jest **prototyp** – kliknięcie „Zarezerwuj termin” nie zapisuje w bazie; payload zobaczysz w **konsoli przeglądarki**.
