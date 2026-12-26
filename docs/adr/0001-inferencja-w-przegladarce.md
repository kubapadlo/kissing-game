# Inferencja w przeglądarce, bez backendu

Model YOLO11n-pose działa w całości w przeglądarce (ONNX Runtime Web w web workerze), a aplikacja to wyłącznie pliki statyczne. Wybraliśmy to zamiast serwera z modelem, bo zależy nam na płynności bez opóźnień sieci i na darmowym wdrożeniu, a obraz z kamery nie opuszcza urządzenia.

## Consequences

- Szybkość zależy od sprzętu użytkownika.
- Model trafia do każdego użytkownika. YOLO11 jest na licencji AGPL-3.0, więc repo jest publiczne i na tej samej licencji.
