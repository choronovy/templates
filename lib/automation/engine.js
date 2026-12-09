import { matchKeywordRule } from './matcher.js';
import { evaluateConditions, isWithinBusinessHours } from './conditions.js';

export const DEFAULT_WELCOME_REPLY =
  'Halo kak! Terima kasih sudah menghubungi kami. Ada yang bisa kami bantu hari ini?';

/**
 * Pure, testable automation decision engine.
 * Evaluates rules sorted by priority DESC, createdAt ASC and selects at most one reply.
 *
 * Returns:
 * {
 *   action: 'SEND_WELCOME_REPLY' | 'SEND_RULE_REPLY' | 'SEND_FALLBACK_REPLY' | 'SEND_DEFAULT_REPLY' | 'SKIP',
 *   reason: string,
 *   rule: object | null,
 *   matchedKeyword: string | null,
 *   replyText: string | null,
 *   replyMediaType: 'NONE' | 'IMAGE' | 'VIDEO',
 *   replyMediaUrl: string | null
 * }
 */
export function evaluateAutomationDecision({
  messageText = '',
  messageType = 'TEXT',
  channel = 'DM',
  rules = [],
  settings = null,
  account = null,
  conversation = null,
  isFirstDm = false,
  now = new Date()
}) {
  if (!settings?.isBotEnabled || !settings?.isAutoReplyEnabled) {
    return {
      action: 'SKIP',
      reason: 'AUTOMATION_DISABLED',
      rule: null,
      matchedKeyword: null,
      replyText: null,
      replyMediaType: 'NONE',
      replyMediaUrl: null
    };
  }

  if (account && account.connectionStatus && account.connectionStatus !== 'CONNECTED') {
    return {
      action: 'SKIP',
      reason: 'ACCOUNT_NOT_CONNECTED',
      rule: null,
      matchedKeyword: null,
      replyText: null,
      replyMediaType: 'NONE',
      replyMediaUrl: null
    };
  }

  if (conversation?.handoverStatus === 'HUMAN') {
    return {
      action: 'SKIP',
      reason: 'HUMAN_HANDOVER_ACTIVE',
      rule: null,
      matchedKeyword: null,
      replyText: null,
      replyMediaType: 'NONE',
      replyMediaUrl: null
    };
  }

  // Enforce configured business hours if enabled globally in BotSetting
  if (settings.businessHoursEnabled) {
    const inside = isWithinBusinessHours(settings.businessHoursJson, settings.timezone, now);
    if (!inside) {
      if (settings.defaultReply && settings.defaultReply.trim()) {
        return {
          action: 'SEND_DEFAULT_REPLY',
          reason: 'OUTSIDE_BUSINESS_HOURS',
          rule: null,
          matchedKeyword: null,
          replyText: settings.defaultReply.trim(),
          replyMediaType: 'NONE',
          replyMediaUrl: null
        };
      }
      return {
        action: 'SKIP',
        reason: 'OUTSIDE_BUSINESS_HOURS',
        rule: null,
        matchedKeyword: null,
        replyText: null,
        replyMediaType: 'NONE',
        replyMediaUrl: null
      };
    }
  }

  // Send welcome greeting automatically on a customer's very first DM
  if (isFirstDm) {
    const bhCfg =
      settings.businessHoursJson && typeof settings.businessHoursJson === 'object'
        ? settings.businessHoursJson
        : {};
    const welcomeEnabled = bhCfg.welcomeEnabled !== false;
    if (welcomeEnabled) {
      const welcomeText =
        typeof bhCfg.welcomeReply === 'string' && bhCfg.welcomeReply.trim()
          ? bhCfg.welcomeReply.trim()
          : DEFAULT_WELCOME_REPLY;
      return {
        action: 'SEND_WELCOME_REPLY',
        reason: 'FIRST_DM_GREETING',
        rule: null,
        matchedKeyword: null,
        replyText: welcomeText,
        replyMediaType: 'NONE',
        replyMediaUrl: null
      };
    }
  }

  const activeRules = [...(rules || [])]
    .filter((r) => Boolean(r.isActive))
    .filter((r) => !r.channel || r.channel === 'ALL' || r.channel === channel)
    .sort((a, b) => {
      const prioDiff = (Number(b.priority) || 0) - (Number(a.priority) || 0);
      if (prioDiff !== 0) return prioDiff;
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return aTime - bTime;
    });

  const conditionContext = {
    messageText,
    messageType,
    channel,
    settings,
    account,
    conversation,
    now
  };

  for (const rule of activeRules) {
    const kwResult = matchKeywordRule(messageText, rule.keywords, rule.matchType);
    if (!kwResult.matched) continue;

    const condPassed = evaluateConditions(rule.conditions || [], conditionContext);
    if (!condPassed) continue;

    if (rule.stopAutomation) {
      return {
        action: 'SKIP',
        reason: 'STOP_AUTOMATION_RULE',
        rule,
        matchedKeyword: kwResult.matchedKeyword,
        replyText: null,
        replyMediaType: 'NONE',
        replyMediaUrl: null
      };
    }

    return {
      action: 'SEND_RULE_REPLY',
      reason: 'RULE_MATCHED',
      rule,
      matchedKeyword: kwResult.matchedKeyword,
      replyText: rule.replyText,
      replyMediaType: rule.replyMediaType || 'NONE',
      replyMediaUrl: rule.replyMediaUrl || null
    };
  }

  if (settings.fallbackReply && settings.fallbackReply.trim()) {
    return {
      action: 'SEND_FALLBACK_REPLY',
      reason: 'FALLBACK_REPLY',
      rule: null,
      matchedKeyword: null,
      replyText: settings.fallbackReply.trim(),
      replyMediaType: 'NONE',
      replyMediaUrl: null
    };
  }

  return {
    action: 'SKIP',
    reason: 'NO_RULE_MATCHED',
    rule: null,
    matchedKeyword: null,
    replyText: null,
    replyMediaType: 'NONE',
    replyMediaUrl: null
  };
}
