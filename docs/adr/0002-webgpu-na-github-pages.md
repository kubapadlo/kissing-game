# WebGPU na GitHub Pages, z jednowątkowym WASM jako rezerwą

Inferencja działa na WebGPU, a gdy przeglądarka go nie ma, na jednowątkowym WASM. Stronę hostuje GitHub Pages, więc kod, CI i hosting są w jednym miejscu.

## Considered Options

- **Wielowątkowy WASM na Cloudflare Pages**: Cloudflare pozwala ustawić wymagane nagłówki COOP/COEP, ale liczyłby tylko procesor.
- **WebGPU na Cloudflare Pages**: plik WASM potrzebny do WebGPU w onnxruntime-web 1.31.1 ma 27,42 MiB, a limit pliku to 25 MiB. Trzeba by go pobierać z zewnętrznego CDN.

## Consequences

GitHub Pages nie pozwala ustawić nagłówków COOP/COEP, więc rezerwowy WASM nie może użyć wątków i będzie wyraźnie wolniejszy.
