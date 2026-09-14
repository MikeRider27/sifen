import { Matches } from "class-validator";

export class CreateCscDto {
  @Matches(/^000[12]$/, { message: 'idCsc debe ser "0001" o "0002" (hasta 2 CSC activos por tenant, ver MT §13.8)' })
  idCsc!: string;

  @Matches(/^[A-Za-z0-9]{32}$/, { message: "El CSC debe ser un secreto alfanumérico de 32 caracteres" })
  secret!: string;
}
