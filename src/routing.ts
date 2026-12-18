/** Member and synthesis route resolution over DSH model roles and delegation policy. @module @snnh/dsh-better-swarm/routing */
import type { Context } from '@deepseek-ai/cordis'
import type { Agent, AgentOptions } from '@deepseek-ai/dsh-agent'
import { ReasoningEffortId } from '@deepseek-ai/dsh-llm'
import { ToolArgsError, ToolContextUnavailableError } from '@deepseek-ai/dsh-tools'
import { parentAgentOptionsForDelegation } from '@deepseek-ai/dsh-subagent'
import type { ResolvedConfig } from './config.ts'
import { SwarmError } from './error.ts'

/** Model route fields accepted by swarm members and the synthesis round. */
export interface RouteRequest {
  readonly role?: string
  readonly provider?: string
  readonly model?: string
  readonly reasoning_effort?: string
}

/** Concrete route chosen for one member or synthesis round. */
export interface ResolvedRoute {
  readonly provider: string
  readonly model: string
  readonly reasoningEffort?: ReasoningEffortId
  readonly role?: string
}

/** Member route resolution including the child agent options to pass at startup. */
export interface MemberRoute {
  readonly route: ResolvedRoute
  readonly agentOptions?: AgentOptions
}

interface RoleResolution {
  readonly role?: string
  readonly provider?: string
  readonly model?: string
  readonly reasoningEffort?: string
}

interface ModelRoleServiceLike {
  resolveRole(roleId: string): Promise<RoleResolution | undefined>
}

interface ModelSelectionSettingsLike {
  allowedRoutes(): readonly { readonly provider: string; readonly model: string }[] | undefined
}

function asService<T>(ctx: Context, name: string, required: readonly string[]): T | undefined {
  const value: unknown = ctx.get(name)
  if (typeof value !== 'object' || value === null) return undefined
  for (const key of required) {
    const member: unknown = Reflect.get(value, key)
    if (typeof member !== 'function') return undefined
  }
  return value as T
}

function nonEmpty(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return trimmed.length === 0 ? undefined : trimmed
}

function assertPairing(request: RouteRequest, allowRole: boolean): void {
  const role = nonEmpty(request.role)
  const provider = nonEmpty(request.provider)
  const model = nonEmpty(request.model)
  const effort = nonEmpty(request.reasoning_effort)
  if (role !== undefined && (provider !== undefined || model !== undefined || effort !== undefined)) {
    throw new ToolArgsError(['pass either role or provider + model + reasoning_effort, not both'])
  }
  if (!allowRole && role !== undefined) {
    throw new ToolArgsError(['role is not accepted here'])
  }
  if ((provider === undefined) !== (model === undefined)) {
    throw new ToolArgsError(['provider and model must be supplied together'])
  }
  if (effort !== undefined && (provider === undefined || model === undefined)) {
    throw new ToolArgsError(['reasoning_effort requires both provider and model'])
  }
}

function routeFromParts(provider: string, model: string, effort: string | undefined, role: string | undefined): ResolvedRoute {
  return {
    provider,
    model,
    ...(effort === undefined ? {} : { reasoningEffort: ReasoningEffortId(effort) }),
    ...(role === undefined ? {} : { role }),
  }
}

function assertExplicitRouteAllowed(ctx: Context, parentOptions: AgentOptions, provider: string, model: string): void {
  const settings = asService<ModelSelectionSettingsLike>(ctx, 'subagentModelSelection', ['allowedRoutes'])
  const policy = settings?.allowedRoutes()
  const allowed = policy === undefined
    ? provider === parentOptions.provider && model === parentOptions.model
    : policy.some(route => route.provider === provider && route.model === model)
  if (allowed) return
  const suffix = policy === undefined
    ? '; while subagent model selection is disabled, explicit selection is limited to the parent route'
    : ''
  throw new SwarmError('SWARM_ROUTE_NOT_ALLOWED', `child LLM route "${provider}/${model}" is not allowed by the current subagent model selection setting${suffix}`)
}

async function preflightRoute(ctx: Context, route: ResolvedRoute, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted()
  const llm = ctx.get('llm')
  if (llm === undefined) {
    throw new ToolContextUnavailableError('spawn_swarm route preflight requires the LLM service')
  }
  await llm.resolveCallConfig({
    provider: route.provider,
    model: route.model,
    ...(route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort }),
  }, signal)
  signal.throwIfAborted()
}

async function resolveRoleRoute(ctx: Context, role: string, signal: AbortSignal): Promise<ResolvedRoute> {
  signal.throwIfAborted()
  const service = asService<ModelRoleServiceLike>(ctx, 'modelRoles', ['resolveRole'])
  if (service === undefined) {
    throw new SwarmError('SWARM_ROLE_UNAVAILABLE', `role "${role}" requires @snnh/dsh-role-config; omit role or install role-config`)
  }
  const resolved = await service.resolveRole(role)
  signal.throwIfAborted()
  if (resolved === undefined) {
    throw new SwarmError('SWARM_ROLE_UNAVAILABLE', `model role "${role}" is not configured or has no available member; omit role or configure it in role-config`)
  }
  const provider = nonEmpty(resolved.provider)
  const model = nonEmpty(resolved.model)
  if (provider === undefined || model === undefined) {
    throw new SwarmError('SWARM_ROLE_UNAVAILABLE', `model role "${role}" resolved without a provider/model route`)
  }
  const route = routeFromParts(provider, model, nonEmpty(resolved.reasoningEffort), resolved.role ?? role)
  await preflightRoute(ctx, route, signal)
  return route
}

function parentRoute(parent: Agent, parentOptions: AgentOptions): ResolvedRoute {
  const provider = nonEmpty(parentOptions.provider)
  const model = nonEmpty(parentOptions.model)
  if (provider === undefined || model === undefined) {
    throw new ToolContextUnavailableError('spawn_swarm requires the calling agent to have a complete model selection')
  }
  const effort = parent.model.current()?.reasoningEffort ?? parentOptions.reasoningEffort
  return routeFromParts(provider, model, effort, undefined)
}

function childOptions(parentOptions: AgentOptions, route: ResolvedRoute): AgentOptions {
  const options: AgentOptions = { ...parentOptions, provider: route.provider, model: route.model }
  delete options.reasoningEffort
  if (route.reasoningEffort !== undefined) options.reasoningEffort = route.reasoningEffort
  return options
}

/**
 * Resolve one member route from call/item fields, the configured default role, or parent inheritance.
 * @param ctx - plugin context with optional LLM, role, and selection services.
 * @param parent - calling agent whose route and options are inherited when no route is requested.
 * @param request - merged call/item route fields.
 * @param config - resolved plugin settings carrying `defaultRole`.
 * @param signal - validation cancellation.
 * @returns the effective route and child options when selection overrides parent inheritance.
 */
export async function resolveMemberRoute(
  ctx: Context,
  parent: Agent,
  request: RouteRequest,
  config: ResolvedConfig,
  signal: AbortSignal,
): Promise<MemberRoute> {
  signal.throwIfAborted()
  assertPairing(request, true)
  const role = nonEmpty(request.role) ?? (nonEmpty(request.provider) === undefined ? config.defaultRole : undefined)
  const provider = nonEmpty(request.provider)
  const model = nonEmpty(request.model)
  const effort = nonEmpty(request.reasoning_effort)
  const parentOptions = parentAgentOptionsForDelegation(parent)
  if (role !== undefined) {
    const route = await resolveRoleRoute(ctx, role, signal)
    signal.throwIfAborted()
    return { route, agentOptions: childOptions(parentOptions, route) }
  }
  if (provider !== undefined && model !== undefined) {
    assertExplicitRouteAllowed(ctx, parentOptions, provider, model)
    const route = routeFromParts(provider, model, effort, undefined)
    await preflightRoute(ctx, route, signal)
    signal.throwIfAborted()
    return { route, agentOptions: childOptions(parentOptions, route) }
  }
  const inherited = parentRoute(parent, parentOptions)
  await preflightRoute(ctx, inherited, signal)
  return { route: inherited }
}

/**
 * Resolve the optional no-tool synthesis route. Omitted fields use the parent route.
 * @param ctx - plugin context with optional LLM, role, and selection services.
 * @param parent - calling agent whose route is inherited when synthesis names none.
 * @param request - synthesis route fields.
 * @param signal - validation cancellation.
 * @returns the concrete synthesis route.
 */
export async function resolveSynthesisRoute(
  ctx: Context,
  parent: Agent,
  request: RouteRequest,
  signal: AbortSignal,
): Promise<ResolvedRoute> {
  signal.throwIfAborted()
  assertPairing(request, true)
  const role = nonEmpty(request.role)
  const provider = nonEmpty(request.provider)
  const model = nonEmpty(request.model)
  const effort = nonEmpty(request.reasoning_effort)
  if (role !== undefined) return resolveRoleRoute(ctx, role, signal)
  const parentOptions = parentAgentOptionsForDelegation(parent)
  if (provider !== undefined && model !== undefined) {
    assertExplicitRouteAllowed(ctx, parentOptions, provider, model)
    const route = routeFromParts(provider, model, effort, undefined)
    await preflightRoute(ctx, route, signal)
    signal.throwIfAborted()
    return route
  }
  const derived = parentRoute(parent, parentOptions)
  await preflightRoute(ctx, derived, signal)
  signal.throwIfAborted()
  return derived
}
