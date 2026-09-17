/** Se lanza cuando una respuesta XML de SIFEN no tiene la forma esperada por ninguno de los parsers. */
export class SifenResponseParseError extends Error {
  readonly rawResponseXml: string;

  constructor(message: string, rawResponseXml: string) {
    super(message);
    this.name = "SifenResponseParseError";
    this.rawResponseXml = rawResponseXml;
  }
}

/** Busca el primer elemento con ese tag en todo el documento (namespace-agnostic, como el resto del parsing acá). */
export function firstElementText(doc: Document, tagName: string): string | undefined {
  const el = doc.getElementsByTagName(tagName)[0];
  return el?.textContent?.trim() ?? undefined;
}
