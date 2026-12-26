/** Bok kwadratowego wejścia modelu. Ta sama wartość co w tools/export_model.py. */
export const INPUT_SIZE = 512

/** Próg z CONTEXT.md: najmniejsza pewność, przy której punkt ucha to widoczne ucho. */
export const EAR_THRESHOLD = 0.5

/** Najmniejsza pewność, przy której kandydat modelu to osoba. */
export const PERSON_THRESHOLD = 0.5

/** Powyżej takiego pokrycia ramek (IoU) dwa wykrycia to ta sama osoba. Domyślna wartość ultralytics. */
export const DUPLICATE_IOU = 0.7
