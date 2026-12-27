# SFA — Advanced Internal Management System

Modular operations management application built with Next.js, TypeScript, Prisma and PostgreSQL.

## Funkcjonalności

- Dashboard operacyjny z liczbami operatorów, jednostek i zadań
- Rejestr personelu, profile, historia stanowisk i dezaktywacja/archiwizacja
- Zadania z priorytetami, odpowiedzialnymi, terminami, komentarzami i historią
- Centrum dokumentów z kategoriami, poziomami dostępu i wyszukiwaniem
- Komunikaty organizacyjne
- Dziennik aktywności tylko do odczytu dla poziomu dostępu 8+
- Autoryzacja Credentials, role użytkowników i serwerowa kontrola poziomów 1–10

## Wymagania

- Node.js 20+
- PostgreSQL 16+

## Konfiguracja

1. Skopiuj `.env.example` do `.env.local`.
2. Ustaw `DATABASE_URL`, `AUTH_SECRET`, oraz opcjonalnie dane administratora startowego.
3. Zainstaluj zależności: `npm install`.
4. Wdróż migrację: `npm run db:migrate`.
5. Opcjonalnie utwórz konto startowe: `npm run db:seed`.
6. Uruchom aplikację: `npm run dev`.

W środowisku produkcyjnym ustaw silną, losową wartość `AUTH_SECRET` i nie używaj danych administratora z repozytorium.

## Migracja bazy

Migracja początkowa znajduje się w `prisma/migrations/20261227000000_init/migration.sql`.

## Walidacja

- `npm test`
- `npm run lint`
- `npm exec tsc -- --noEmit`
- `npm run build`