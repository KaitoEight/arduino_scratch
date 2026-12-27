import * as Blockly from 'blockly';
import * as Vi from 'blockly/msg/vi';

let localeApplied = false;

export function applyVietnameseLocale(): void {
  if (localeApplied) return;
  const msgObj = ((Vi as unknown as { default?: Record<string, string> }).default ?? Vi) as Record<
    string,
    string
  >;
  Blockly.setLocale(msgObj);
  localeApplied = true;
}
