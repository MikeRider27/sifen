/**
 * Validador de reglas de negocio "propio", basado en las reglas explícitas
 * del Manual Técnico v150 (capítulo 12) que Zod no puede expresar como tipo
 * (comparaciones entre dos campos, contenido cruzado entre grupos). No
 * reemplaza una validación XSD real: no hay un XSD v150 vigente en `docs/`
 * (el único archivo con ese nombre es un esquema obsoleto de 2018 con una
 * vocabulario de tags incompatible — ver notas en xml/builders). Este
 * validador cubre lo que sí podemos verificar contra el texto del manual.
 */
export interface ValidationIssue {
  /** Código corto y estable, útil para tests y para que un caller reaccione programáticamente. */
  code: string;
  /** Mensaje human-readable, con cita a la página/regla del Manual Técnico cuando aplica. */
  message: string;
  /** Ruta aproximada del campo dentro del DTO de entrada, si corresponde. */
  path?: string;
}

export class DocumentoElectronicoValidationError extends Error {
  readonly issues: ValidationIssue[];

  constructor(issues: ValidationIssue[]) {
    super(
      `Documento Electrónico inválido (${issues.length} problema${issues.length === 1 ? "" : "s"}): ` +
        issues.map((issue) => `[${issue.code}] ${issue.message}`).join("; "),
    );
    this.name = "DocumentoElectronicoValidationError";
    this.issues = issues;
  }
}

export function assertNoIssues(issues: ValidationIssue[]): void {
  if (issues.length > 0) {
    throw new DocumentoElectronicoValidationError(issues);
  }
}
