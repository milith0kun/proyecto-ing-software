export class InscripcionError extends Error {
  status: number;
  detalles?: Record<string, string>;

  constructor(mensaje: string, status = 409, detalles?: Record<string, string>) {
    super(mensaje);
    this.status = status;
    this.detalles = detalles;
  }
}
