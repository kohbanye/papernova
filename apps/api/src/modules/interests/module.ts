import type { WorkerBindings } from "../../bindings"
import { createInterestUseCases } from "./application/interests"
import type { ResolveUserId } from "../auth/module"
import { createInterestRoutes } from "./http/interest-routes"
import { createD1InterestStore } from "./infrastructure/d1-interest-store"

const resolveInterests = ({ DB }: WorkerBindings) =>
  createInterestUseCases(createD1InterestStore(DB))

export const createInterestModule = (resolveUserId: ResolveUserId, resolve = resolveInterests) =>
  createInterestRoutes(resolve, resolveUserId)
