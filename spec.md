Prosta Strona internertowa rozponajaca ile uszu widac na ekranie
Frontend i logika ma byc prosta. projekt ma uczyc architektury i wdrozenia.
wdrozenie ma byc darmowe

Model yolo11-pose z infernecją w przegldarce gdyz potrzebna szybkosc i plynnosc
W formacie onnx na onnx runtime web

skorzystaj z web workers

frontend zrob w react

---

# Ustalenia (2026-12-26)

Pojęcia: `CONTEXT.md`. Decyzje o inferencji i hostingu: `docs/adr/`.

## Zakres
- Cel nauki: architektura frontendu (UI, worker, czysta logika) oraz CI/CD i hosting statyczny.
- Źródło obrazu: tylko kamera na żywo, oddzielona od reszty kodu.
- Wiele osób w kadrze, bez trackera.
- Cel szybkości: podgląd 30 FPS i co najmniej 15 inferencji/s na laptopie z aktualnym Chrome lub Edge. Telefon działa, ale bez gwarancji szybkości.

## Architektura
- React, TypeScript, Vite, zwykły CSS.
- Worker wykonuje cały potok: skalowanie klatki, inferencję, dekodowanie i liczenie uszu. Dostaje `ImageBitmap`, zwraca listę uszu i ich liczbę.
- W workerze jest najwyżej jedna klatka. Po wyniku bierzemy najnowszą, a pozostałe pomijamy.
- Dekodowanie, usuwanie duplikatów osób, próg i liczenie to czyste funkcje.
- Próg 0,5 jako stała w jednym miejscu. Wynik bez wygładzania.
- Model ONNX (wejście 512) leży w repo w wersjach fp16 i fp32, razem ze skryptem eksportu w Pythonie. Domyślnie działa fp16 na WebGPU. Wersja fp32 jest rezerwą dla urządzeń bez `shader-f16` i dla WASM.

## Interfejs
- Po polsku: podgląd wideo, liczba uszu i kropki na uszach. FPS i czas inferencji w panelu debugowania.
- Podgląd odbity jak w lustrze, kropki odbite razem z nim. Wideo jest płynne, kropki mogą się lekko spóźniać.
- Model ładuje się od razu, kamera dopiero po kliknięciu „Włącz kamerę”.
- Osobne komunikaty: ładowanie modelu, brak zgody, brak kamery, błąd modelu. Dopisek, że obraz nie opuszcza urządzenia.

## Testy i wdrożenie
- Automatycznie tylko testy jednostkowe czystych funkcji. Działanie w przeglądarce sprawdza autor ręcznie.
- GitHub Actions: pull request uruchamia lint, typy, testy i build. Merge do `main` robi to samo i publikuje na GitHub Pages.
- Repo publiczne, licencja AGPL-3.0.

## Domyślne zachowania
- Na telefonie działa przednia kamera, bez przełączania.
- Po włączeniu kamery przycisk zmienia się w „Wyłącz kamerę”.
- Gdy karta przeglądarki jest ukryta, inferencja się zatrzymuje.
- Panel debugowania jest domyślnie zwinięty.

## Kolejność prac
1. Eksport modelu do ONNX i minimalna strona z workerem, która mierzy czas inferencji na laptopie autora (WebGPU, wejście 640). Cel: co najmniej 15 inferencji/s. Zrobione 2026-12-26: fp32 10–14/s, fp16 14–16/s, czyli bez zapasu.
2. Jeśli wynik jest za słaby, najpierw zmiana rozdzielczości wejścia w tym pliku. Zrobione 2026-12-26: wejście 512 z fp16 daje 17–18/s na sztucznym wideo.
3. Interfejs i logika. Zrobione 2026-12-26.
4. CI i wdrożenie. Przed merge'em do `main` autor ręcznie sprawdza lokalny build produkcyjny, także w wariancie WASM.
