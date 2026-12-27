import { BOARDS, type BoardId } from '../boards';

export interface ProjectFile {
  version: 1;
  name: string;
  boardId: BoardId;
  updatedAt: string;
  workspaceState: Record<string, unknown>;
}

const AUTOSAVE_KEY = 'esp32-blockly-studio:autosave:v1';

export function serializeProject(
  name: string,
  boardId: BoardId,
  workspaceState: Record<string, unknown>,
): ProjectFile {
  return {
    version: 1,
    name: name.trim() || 'Du_an_ESP32',
    boardId,
    updatedAt: new Date().toISOString(),
    workspaceState,
  };
}

export function parseProjectJson(raw: string): ProjectFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('File dự án không đúng định dạng JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Nội dung file dự án không hợp lệ.');
  }

  const obj = parsed as Partial<ProjectFile>;
  if (obj.version !== 1 || !obj.workspaceState || typeof obj.workspaceState !== 'object') {
    throw new Error('File dự án thiếu dữ liệu khối lệnh hoặc phiên bản không được hỗ trợ.');
  }

  const boardId: BoardId =
    typeof obj.boardId === 'string' && obj.boardId in BOARDS
      ? (obj.boardId as BoardId)
      : 'esp32-devkit';

  return {
    version: 1,
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : 'Du_an_ESP32',
    boardId,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    workspaceState: obj.workspaceState,
  };
}

export function downloadProjectFile(project: ProjectFile): void {
  const safeName = project.name.replace(/[^a-zA-Z0-9_\-\u00C0-\u024F\u1E00-\u1EFF]+/g, '_');
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName || 'esp32_project'}.esp32blockly.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function saveAutosave(project: ProjectFile): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(project));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAutosave(): ProjectFile | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    return parseProjectJson(raw);
  } catch {
    return null;
  }
}
