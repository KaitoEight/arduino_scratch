import type * as Blockly from 'blockly';
import type { BoardConfig } from '../../boards';
import type { Language } from '../../i18n';
import { generateArduinoCppCode } from './arduinoCpp';
import { generateMicroPythonCode } from './micropython';

export { generateArduinoCppCode } from './arduinoCpp';
export { generateMicroPythonCode, registerMicroPythonGenerators } from './micropython';

export function generateBoardCode(
  workspace: Blockly.Workspace,
  board: BoardConfig,
  lang?: Language,
): string {
  if (board.codeTarget === 'arduino-cpp') {
    return generateArduinoCppCode(workspace, board, lang ?? 'vi');
  }
  return generateMicroPythonCode(workspace, board, lang);
}
