const DAY_NAME_TO_INDEX = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6
};

/**
 * Evaluates whether a given Date falls inside configured business hours & timezone.
 */
export function isWithinBusinessHours(businessHoursJson, timezone = 'Asia/Jakarta', now = new Date()) {
  if (!businessHoursJson) return true;
  let cfg = businessHoursJson;
  if (typeof cfg === 'string') {
    try {
      cfg = JSON.parse(cfg);
    } catch (_) {
      return true;
    }
  }

  const startStr = cfg.start || '09:00';
  const endStr = cfg.end || '17:00';
  const days = Array.isArray(cfg.days) ? cfg.days : [1, 2, 3, 4, 5];

  let weekdayShort = 'Mon';
  let hourStr = '12';
  let minuteStr = '00';

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || 'Asia/Jakarta',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(now);

    for (const p of parts) {
      if (p.type === 'weekday') weekdayShort = p.value;
      if (p.type === 'hour') hourStr = p.value;
      if (p.type === 'minute') minuteStr = p.value;
    }
  } catch (_) {
    // Fallback to UTC if an invalid timezone string was saved
    const utcDay = now.getUTCDay();
    const utcMins = now.getUTCHours() * 60 + now.getUTCMinutes();
    return checkMinutesRange(utcDay, utcMins, days, startStr, endStr);
  }

  const dayIndex = DAY_NAME_TO_INDEX[weekdayShort] ?? now.getUTCDay();
  const currentMinutes = (Number(hourStr) % 24) * 60 + Number(minuteStr);
  return checkMinutesRange(dayIndex, currentMinutes, days, startStr, endStr);
}

function checkMinutesRange(dayIndex, currentMinutes, allowedDays, startStr, endStr) {
  if (!allowedDays.includes(dayIndex)) return false;
  const [sh, sm] = startStr.split(':').map(Number);
  const [eh, em] = endStr.split(':').map(Number);
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  if (endMins >= startMins) {
    return currentMinutes >= startMins && currentMinutes <= endMins;
  }
  // Overnight window (e.g. 22:00 - 06:00)
  return currentMinutes >= startMins || currentMinutes <= endMins;
}

/**
 * Evaluates a single condition row against the incoming message & account context.
 */
export function evaluateSingleCondition(condition, context) {
  const type = String(condition.conditionType || '').toUpperCase();
  const operator = String(condition.operator || 'EQUALS').toUpperCase();
  const expectedRaw = String(condition.conditionValue ?? '').trim();
  const expected = expectedRaw.toLowerCase();
  const text = String(context.messageText || '').trim().toLowerCase();

  let passed = false;

  switch (type) {
    case 'MESSAGE_CONTAINS':
      passed = Boolean(expected) && text.includes(expected);
      break;
    case 'MESSAGE_EXACT':
      passed = Boolean(expected) && text === expected;
      break;
    case 'MESSAGE_STARTS_WITH':
      passed = Boolean(expected) && text.startsWith(expected);
      break;
    case 'MESSAGE_TYPE': {
      const actualType = String(context.messageType || 'TEXT').toLowerCase();
      if (operator === 'IN') {
        const list = expected.split(',').map((s) => s.trim()).filter(Boolean);
        passed = list.includes(actualType);
      } else {
        passed = actualType === expected;
      }
      break;
    }
    case 'BUSINESS_HOURS': {
      const inHours = isWithinBusinessHours(
        context.settings?.businessHoursJson,
        context.settings?.timezone,
        context.now || new Date()
      );
      const wantInside = expected === '' || expected === 'true' || expected === 'inside' || expected === '1';
      passed = wantInside ? inHours : !inHours;
      break;
    }
    case 'ACCOUNT_STATUS': {
      const actualStatus = String(context.account?.connectionStatus || '').toLowerCase();
      passed = actualStatus === expected;
      break;
    }
    case 'AUTOMATION_ENABLED': {
      const enabled = Boolean(context.settings?.isBotEnabled && context.settings?.isAutoReplyEnabled);
      const wantEnabled = expected === '' || expected === 'true' || expected === '1';
      passed = enabled === wantEnabled;
      break;
    }
    case 'HANDOVER_STATUS': {
      const actualHandover = String(context.conversation?.handoverStatus || 'BOT').toLowerCase();
      passed = actualHandover === expected;
      break;
    }
    default:
      passed = false;
  }

  return operator === 'NOT_EQUALS' ? !passed : passed;
}

/**
 * Evaluates a rule's conditions list combining AND and OR groups.
 * All AND conditions must pass, and if OR conditions exist, at least one OR condition must pass.
 */
export function evaluateConditions(conditions = [], context = {}) {
  if (!Array.isArray(conditions) || conditions.length === 0) {
    return true;
  }

  const andConditions = conditions.filter((c) => String(c.logicalGroup || 'AND').toUpperCase() !== 'OR');
  const orConditions = conditions.filter((c) => String(c.logicalGroup || '').toUpperCase() === 'OR');

  const andPassed = andConditions.every((cond) => evaluateSingleCondition(cond, context));
  if (!andPassed) return false;

  if (orConditions.length > 0) {
    return orConditions.some((cond) => evaluateSingleCondition(cond, context));
  }

  return true;
}
