# Licznik uszu

Strona, która na żywo pokazuje, ile uszu widać w obrazie z kamery użytkownika.

## Language

**Osoba**:
Człowiek wykryty przez model w jednej klatce, bez tożsamości między klatkami.
_Avoid_: użytkownik, twarz, track

**Widoczne ucho**:
Punkt ucha wykrytej osoby, którego pewność jest co najmniej równa progowi. Ucho zasłonięte włosami też jest widoczne, jeśli model przekroczy próg.
_Avoid_: wykryte ucho, odsłonięte ucho

**Próg**:
Najmniejsza pewność modelu, przy której punkt ucha uznajemy za widoczne ucho.
_Avoid_: czułość, dokładność

**Liczba uszu**:
Suma widocznych uszu wszystkich osób w jednej klatce, a nie liczba unikalnych uszu w czasie.
_Avoid_: licznik łączny, liczba unikalnych uszu
