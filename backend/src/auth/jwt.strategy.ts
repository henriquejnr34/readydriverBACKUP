import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor() {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: process.env.SUPABASE_JWT_SECRET,
        });
    }

    async validate(payload: any) {
        // Supabase payload generally contains specific fields.
        // We return the payload which injects it into the Request object
        return { userId: payload.sub, email: payload.email, role: payload.role };
    }
}
