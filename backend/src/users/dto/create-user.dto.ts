export class CreateUserDto {
    email: string;
    password?: string;
    name: string;
    role: 'ADMIN' | 'MANAGER' | 'DRIVER';
    plate?: string;
    tenantId: string;
}
