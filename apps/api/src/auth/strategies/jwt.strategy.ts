import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { loadEnv } from "@sifen/config";
import { ExtractJwt, Strategy } from "passport-jwt";
import { AuthenticatedUser } from "../auth.service";

interface JwtPayload {
  sub: string;
  email: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: loadEnv().JWT_SECRET,
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    return { id: payload.sub, email: payload.email };
  }
}
