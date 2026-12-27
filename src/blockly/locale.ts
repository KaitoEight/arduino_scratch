import * as Blockly from 'blockly';
import * as En from 'blockly/msg/en';
import * as Vi from 'blockly/msg/vi';
import type { Language } from '../i18n';

function unwrapLocale(mod: unknown): Record<string, string> {
  const maybeDefault = (mod as { default?: Record<string, string> }).default;
  return (maybeDefault ?? mod) as Record<string, string>;
}

export function applyBlocklyLocale(lang: Language): void {
  const msgObj = lang === 'en' ? unwrapLocale(En) : unwrapLocale(Vi);
  Blockly.setLocale(msgObj);
}
