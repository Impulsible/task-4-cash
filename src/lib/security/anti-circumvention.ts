// src/lib/security/anti-circumvention.ts

export const MASKED_NOTICE = "[Contact info hidden until hired via Escrow]";

/**
 * 🛡️ ANTI-CIRCUMVENTION REGEX PATTERNS
 * Catches Nigerian and international phone formats, obfuscated phone digits,
 * emails, Instagram handles/links, Snapchat IDs/links, social apps, solicitations,
 * and external payment methods (Opay, PalmPay, Moniepoint, cash, direct transfer).
 */

// Matches phone numbers including spaced/dashed/dotted Nigerian numbers
export const PHONE_REGEX =
  /(?:(?:\+?234|0)[-\s\.]*(?:70|80|81|90|91|80|70)[-\s\.]*\d[-\s\.]*\d[-\s\.]*\d[-\s\.]*\d[-\s\.]*\d[-\s\.]*\d[-\s\.]*\d[-\s\.]*\d)|(?:\b\d{3}[-\s\.]?\d{4}[-\s\.]?\d{4}\b)|(?:\b\d{4}[-\s\.]?\d{3}[-\s\.]?\d{4}\b)|(?:\b0[1-9]\d{8,9}\b)|(?:\b\d{10,14}\b)/gi;

// Matches spelled-out digits (e.g., "zero eight zero three...")
export const SPELLED_PHONE_REGEX =
  /\b(?:zero|oh|one|two|three|four|five|six|seven|eight|nine)[-\s]+(?:zero|oh|one|two|three|four|five|six|seven|eight|nine)[-\s]+(?:zero|oh|one|two|three|four|five|six|seven|eight|nine)[-\s]+(?:zero|oh|one|two|three|four|five|six|seven|eight|nine)\b/gi;

// Matches email addresses with standard and obfuscated formats (e.g. name [at] gmail [dot] com)
export const EMAIL_REGEX =
  /(?:[a-zA-Z0-9._%+-]+(?:\s*@\s*|\s*(?:\[at\]|\(at\)|\bat\b)\s*)[a-zA-Z0-9.-]+(?:\s*\.\s*|\s*(?:\[dot\]|\(dot\)|\bdot\b)\s*)(?:com|ng|net|org|edu|gov|co|io|dev|app|me|co\.ng)\b)|(?:\b[a-zA-Z0-9._%+-]+\s*(?:@|\[at\]|\(at\)|\bat\b)\s*(?:gmail|yahoo|outlook|hotmail|icloud|protonmail|yandex|mail|live)\b)/gi;

// Matches Instagram links, handles, and phrases ("dm me on ig @username", "insta: handle")
export const INSTAGRAM_REGEX =
  /(?:(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|instagr\.am)\/[a-zA-Z0-9_.\-%?=&#]+)|(?:\b(?:instagram|insta|ig)\b(?:\s*(?:id|handle|username|user|page|account|dm|chat|is|:|-|=|\bat\b)\s*)+[:\-\s=]*[@]?[a-zA-Z0-9._\-]{3,30}\b)|(?:\b(?:dm|message|reach|contact|find|add|follow)\s+(?:me\s+)?(?:on|via|at)?\s*(?:ig|insta|instagram)\b(?:\s*[:\-\s=]*[@]?[a-zA-Z0-9._\-]{3,30})?)/gi;

// Matches Snapchat links, handles, and phrases ("snap me: handle", "add me on snap")
export const SNAPCHAT_REGEX =
  /(?:(?:https?:\/\/)?(?:www\.)?snapchat\.com\/add\/[a-zA-Z0-9_.\-%?=&#]+)|(?:\b(?:snapchat|snap|sc)\b(?:\s*(?:id|handle|username|user|chat|is|:|-|=|\bat\b)\s*)+[:\-\s=]*[@]?[a-zA-Z0-9._\-]{3,30}\b)|(?:\b(?:add|message|reach|find)\s+(?:me\s+)?(?:on|via|at)?\s*(?:snap|snapchat|sc)\b(?:\s*[:\-\s=]*[@]?[a-zA-Z0-9._\-]{3,30})?)/gi;

// Matches direct social links (WhatsApp, Telegram, TikTok, Discord, Twitter/X, Facebook)
export const SOCIAL_URL_REGEX =
  /(?:https?:\/\/)?(?:www\.)?(?:wa\.me|api\.whatsapp\.com|whatsapp\.com|t\.me|telegram\.me|facebook\.com|fb\.me|twitter\.com|x\.com|tiktok\.com|discord\.gg|discordapp\.com)\/[a-zA-Z0-9_.\-%?=&#]+/gi;

// Matches social usernames and handles
export const OTHER_SOCIAL_REGEX =
  /\b(?:whatsapp|wa|telegram|tg|t\.me|tiktok|discord|twitter|x\.com|facebook|fb)\b(?:\s*(?:id|handle|username|number|chat|dm|is|:|-|=|\bat\b)\s*)+[:\-\s=]*[@\+]?[0-9a-zA-Z._\-]{3,30}\b/gi;

// Matches contact solicitation attempts
export const SOLICIT_CONTACT_REGEX =
  /\b(?:drop\s+(?:your|ur)\s+(?:digit|number|contact|num|whatsapp|phone|email|ig|snap)|send\s+(?:your|ur)\s+(?:digit|number|contact|num|whatsapp|phone|email|ig|snap)|call\s+me\s+directly|reach\s+me\s+directly|dm\s+me\s+outside|chat\s+outside|take\s+this\s+off\s+platform)\b/gi;

// Matches requests for off-platform payment methods before escrow funding
export const OFF_PLATFORM_KEYWORDS_REGEX =
  /\b(?:pay\s+cash|pay\s+me\s+cash|cash\s+on\s+delivery|pay\s+outside|pay\s+directly|direct\s+transfer|send\s+to\s+my\s+account|my\s+account\s+number|account\s+details|opay|palmpay|kuda\s+bank|moniepoint)\b/gi;

export interface AntiCircumventionValidationResult {
  isValid: boolean;
  isClean: boolean;
  error?: string;
  errorMessage?: string;
  detectedPatterns?: string[];
}

export interface MaskResult {
  cleanContent: string;
  isMasked: boolean;
  detectedCount: number;
}

/**
 * Validates one or more text inputs to ensure no direct contact info, external links, social handles,
 * or off-platform payment solicitations exist before escrow funding.
 */
export function validatePreEscrowContent(
  ...contents: (string | null | undefined)[]
): AntiCircumventionValidationResult {
  const detectedPatterns: string[] = [];

  for (const content of contents) {
    if (!content || typeof content !== "string" || !content.trim()) {
      continue;
    }

    PHONE_REGEX.lastIndex = 0;
    SPELLED_PHONE_REGEX.lastIndex = 0;
    if (PHONE_REGEX.test(content) || SPELLED_PHONE_REGEX.test(content)) {
      if (!detectedPatterns.includes("phone_number")) detectedPatterns.push("phone_number");
    }

    EMAIL_REGEX.lastIndex = 0;
    if (EMAIL_REGEX.test(content)) {
      if (!detectedPatterns.includes("email_address")) detectedPatterns.push("email_address");
    }

    INSTAGRAM_REGEX.lastIndex = 0;
    if (INSTAGRAM_REGEX.test(content)) {
      if (!detectedPatterns.includes("instagram_handle_or_link")) detectedPatterns.push("instagram_handle_or_link");
    }

    SNAPCHAT_REGEX.lastIndex = 0;
    if (SNAPCHAT_REGEX.test(content)) {
      if (!detectedPatterns.includes("snapchat_handle_or_link")) detectedPatterns.push("snapchat_handle_or_link");
    }

    SOCIAL_URL_REGEX.lastIndex = 0;
    OTHER_SOCIAL_REGEX.lastIndex = 0;
    if (SOCIAL_URL_REGEX.test(content) || OTHER_SOCIAL_REGEX.test(content)) {
      if (!detectedPatterns.includes("social_link_or_handle")) detectedPatterns.push("social_link_or_handle");
    }

    SOLICIT_CONTACT_REGEX.lastIndex = 0;
    if (SOLICIT_CONTACT_REGEX.test(content)) {
      if (!detectedPatterns.includes("contact_solicitation")) detectedPatterns.push("contact_solicitation");
    }

    OFF_PLATFORM_KEYWORDS_REGEX.lastIndex = 0;
    if (OFF_PLATFORM_KEYWORDS_REGEX.test(content)) {
      if (!detectedPatterns.includes("off_platform_payment")) detectedPatterns.push("off_platform_payment");
    }
  }

  if (detectedPatterns.length > 0) {
    const errorMsg =
      "Direct contact details (phone numbers, emails, Instagram/Snapchat handles, social links) or external payment requests are not allowed before hiring through Escrow.";
    return {
      isValid: false,
      isClean: false,
      error: errorMsg,
      errorMessage: errorMsg,
      detectedPatterns,
    };
  }

  return {
    isValid: true,
    isClean: true,
    detectedPatterns: [],
  };
}

/**
 * Masks any sensitive contact or social information in a given text if escrow is not funded.
 */
export function maskMessageContent(
  content: string | null | undefined,
  isEscrowFunded: boolean = false,
): MaskResult {
  if (!content || typeof content !== "string") {
    return {
      cleanContent: "",
      isMasked: false,
      detectedCount: 0,
    };
  }

  if (isEscrowFunded) {
    return {
      cleanContent: content,
      isMasked: false,
      detectedCount: 0,
    };
  }

  let maskedText = content;
  let detectedCount = 0;

  const patterns = [
    PHONE_REGEX,
    SPELLED_PHONE_REGEX,
    EMAIL_REGEX,
    INSTAGRAM_REGEX,
    SNAPCHAT_REGEX,
    SOCIAL_URL_REGEX,
    OTHER_SOCIAL_REGEX,
    SOLICIT_CONTACT_REGEX,
    OFF_PLATFORM_KEYWORDS_REGEX,
  ];

  for (const pattern of patterns) {
    pattern.lastIndex = 0;
    if (pattern.test(maskedText)) {
      pattern.lastIndex = 0;
      maskedText = maskedText.replace(pattern, () => {
        detectedCount++;
        return MASKED_NOTICE;
      });
    }
  }

  // Collapse consecutive duplicate masked notices into a single clean badge
  const escapedNotice = MASKED_NOTICE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const duplicateRegex = new RegExp(`(?:${escapedNotice}\\s*)+`, "g");
  maskedText = maskedText.replace(duplicateRegex, `${MASKED_NOTICE} `).trim();

  return {
    cleanContent: maskedText,
    isMasked: detectedCount > 0,
    detectedCount,
  };
}

/**
 * Returns a masked string directly.
 */
export function maskContactInfo(
  content: string | null | undefined,
  isEscrowFunded: boolean = false,
): string {
  return maskMessageContent(content, isEscrowFunded).cleanContent;
}

export function maskSensitiveInfo(text: string | null | undefined): string {
  return maskContactInfo(text, false);
}

/**
 * Standardized function used across proposal lists, task overviews, and dashboards
 */
export function maskAntiCircumventionContact(
  content: string | null | undefined,
  isEscrowFunded: boolean = false,
): string {
  return maskMessageContent(content, isEscrowFunded).cleanContent;
}

export const sanitizeProposalText = maskAntiCircumventionContact;

/**
 * Quick boolean check if content contains direct contact details or social handles.
 */
export function containsDirectContactInfo(
  content: string | null | undefined,
): boolean {
  if (!content || typeof content !== "string") return false;
  return !validatePreEscrowContent(content).isValid;
}