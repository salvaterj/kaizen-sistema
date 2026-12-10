import { createTRPCRouter, membroProcedure } from "~/server/api/trpc";

export const euRouter = createTRPCRouter({
  /** Quem está ligado: usado pelo shell para nome, papel e permissões. */
  get: membroProcedure.query(({ ctx }) => ctx.membro),
});
