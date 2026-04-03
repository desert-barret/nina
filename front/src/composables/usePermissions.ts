import { ref, readonly } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { companiesApi } from '@/services/api'

export type Permission = 'create' | 'edit' | 'delete'

export type BotPerm =
  | 'canViewChats'
  | 'canCreateFlows'
  | 'canEditFlows'
  | 'canConfigureBot'
  | 'canViewAiConfig'
  | 'canEditAiConfig'
  | 'canEditAiPrompt'
  | 'canManageIntegrations'

// Cache de permisos por bot: botId → permisos
const botPermCache = ref<Record<number, Record<BotPerm, boolean>>>({})
const loadedAppId  = ref<number | null>(null)

export function usePermissions() {
  const auth = useAuthStore()

  /**
   * Returns true if the current user has the given global permission.
   * SuperAdmin always has all permissions.
   */
  function can(action: Permission): boolean {
    const user = auth.user
    if (!user) return false
    if (user.isSuperAdmin) return true
    return (user.permissions ?? []).includes(action)
  }

  /**
   * Load bot-level permissions for the current user in a given application.
   * Results are cached; call again with a new appId to refresh.
   */
  async function loadBotPermissions(appId: number): Promise<void> {
    const user = auth.user
    if (!user || user.isSuperAdmin) return // super admins bypass — no need to load

    if (loadedAppId.value === appId) return // already loaded

    try {
      const perms: any[] = (await companiesApi.getMyBotPermissions(appId)) as any[]
      const map: Record<number, Record<BotPerm, boolean>> = {}
      for (const p of perms) {
        map[p.botId] = {
          canViewChats:           !!p.canViewChats,
          canCreateFlows:         !!p.canCreateFlows,
          canEditFlows:           !!p.canEditFlows,
          canConfigureBot:        !!p.canConfigureBot,
          canViewAiConfig:        !!p.canViewAiConfig,
          canEditAiConfig:        !!p.canEditAiConfig,
          canEditAiPrompt:        !!p.canEditAiPrompt,
          canManageIntegrations:  !!p.canManageIntegrations,
        }
      }
      botPermCache.value = map
      loadedAppId.value  = appId
    } catch {
      botPermCache.value = {}
    }
  }

  /**
   * Check a bot-level permission.
   * - SuperAdmin and APP_ADMIN always return true (resolved server-side; locally we check isSuperAdmin).
   * - For AGENT users, checks the cached BotPermission record.
   */
  function canOnBot(permission: BotPerm, botId: number): boolean {
    const user = auth.user
    if (!user) return false
    if (user.isSuperAdmin) return true

    const perms = botPermCache.value[botId]
    if (!perms) return false
    return !!perms[permission]
  }

  /**
   * Returns true if the user has any permission record for a bot (i.e. can access it at all).
   */
  function canAccessBot(botId: number): boolean {
    const user = auth.user
    if (!user) return false
    if (user.isSuperAdmin) return true
    return botId in botPermCache.value
  }

  function clearBotPermissions() {
    botPermCache.value = {}
    loadedAppId.value  = null
  }

  return {
    can,
    canOnBot,
    canAccessBot,
    loadBotPermissions,
    clearBotPermissions,
    botPermCache: readonly(botPermCache),
  }
}
