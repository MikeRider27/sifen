import { ArrayMinSize, IsArray, IsString } from "class-validator";

export class CreateApiKeyDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  scopes!: string[];
}
