import { inspectPermission, inspectToolCall } from '../../../hooks/env-guard/detect.mjs';

export default {
  id: 'env-guard',
  async setup(ctx) {
    await ctx.permission.hook('evaluate', (event) => {
      const verdict = inspectPermission({
        action: event.action,
        resources: event.resources ?? [],
      });
      if (!verdict) return;
      event.effect = 'deny';
      event.message = verdict.reason;
    });

    await ctx.tool.hook('execute.before', (event) => {
      const verdict = inspectToolCall({
        toolName: event.tool,
        toolInput: event.input ?? {},
      });
      if (!verdict) return;
      throw new Error(verdict.reason);
    });
  },
};
