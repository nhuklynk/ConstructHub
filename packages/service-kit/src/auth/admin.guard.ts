import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";

/** System administrator only (spec section 4). */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    if (!context.switchToHttp().getRequest().user?.isAdmin) throw new ForbiddenException();
    return true;
  }
}
