import { createParamDecorator } from '@nestjs/common';
export const CurrentWorkspace = createParamDecorator((data, ctx) => {
    const request = ctx.switchToHttp().getRequest();
    const workspaceMember = request.workspaceMember;
    if (!workspaceMember) {
        return undefined;
    }
    return data ? workspaceMember[data] : workspaceMember;
});
//# sourceMappingURL=current-workspace.decorator.js.map