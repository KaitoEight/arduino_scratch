import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as Blockly from 'blockly';
import { registerEsp32Blocks } from '../blockly/blocks';
import { generateBoardCode, registerMicroPythonGenerators } from '../blockly/generators';
import { applyBlocklyLocale } from '../blockly/locale';
import { stemTheme } from '../blockly/theme';
import { getStemToolbox } from '../blockly/toolbox';
import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';

export interface BlocklyWorkspaceHandle {
  getWorkspaceState: () => Record<string, unknown>;
  loadWorkspaceState: (state: Record<string, unknown>) => void;
  clearWorkspace: () => void;
  regenerateCode: () => void;
}

interface BlocklyWorkspaceProps {
  board: BoardConfig;
  language: Language;
  layoutKey?: string;
  initialState?: Record<string, unknown> | null;
  onCodeChange: (code: string, workspaceState: Record<string, unknown>) => void;
}

export const BlocklyWorkspace = forwardRef<BlocklyWorkspaceHandle, BlocklyWorkspaceProps>(
  function BlocklyWorkspace({ board, language, layoutKey, initialState, onCodeChange }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
    const savedStateRef = useRef<Record<string, unknown> | null>(initialState ?? null);
    const boardRef = useRef<BoardConfig>(board);
    const languageRef = useRef<Language>(language);
    const onCodeChangeRef = useRef(onCodeChange);

    boardRef.current = board;
    languageRef.current = language;
    onCodeChangeRef.current = onCodeChange;

    const emitChange = () => {
      const ws = workspaceRef.current;
      if (!ws) return;
      const code = generateBoardCode(ws, boardRef.current, languageRef.current);
      const state = Blockly.serialization.workspaces.save(ws) as Record<string, unknown>;
      savedStateRef.current = state;
      onCodeChangeRef.current(code, state);
    };

    useImperativeHandle(ref, () => ({
      getWorkspaceState: () => {
        const ws = workspaceRef.current;
        if (!ws) return savedStateRef.current ?? {};
        return Blockly.serialization.workspaces.save(ws) as Record<string, unknown>;
      },
      loadWorkspaceState: (state: Record<string, unknown>) => {
        savedStateRef.current = state;
        const ws = workspaceRef.current;
        if (!ws) return;
        ws.clear();
        Blockly.serialization.workspaces.load(state, ws);
        emitChange();
      },
      clearWorkspace: () => {
        savedStateRef.current = {};
        const ws = workspaceRef.current;
        if (!ws) return;
        ws.clear();
        emitChange();
      },
      regenerateCode: () => {
        emitChange();
      },
    }));

    // Re-inject Blockly cleanly whenever language changes so built-in blocks,
    // custom blocks, toolbox categories, and context menus all re-localize
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      applyBlocklyLocale(language);
      registerEsp32Blocks();
      registerMicroPythonGenerators();
      container.innerHTML = '';

      const workspace = Blockly.inject(container, {
        toolbox: getStemToolbox(language),
        theme: stemTheme,
        renderer: 'zelos',
        grid: {
          spacing: 24,
          length: 3,
          colour: '#CBD5E1',
          snap: true,
        },
        zoom: {
          controls: true,
          wheel: true,
          startScale: 0.92,
          maxScale: 2,
          minScale: 0.4,
          scaleSpeed: 1.15,
        },
        trashcan: true,
        move: {
          scrollbars: true,
          drag: true,
          wheel: false,
        },
      });

      workspaceRef.current = workspace;

      const stateToLoad = savedStateRef.current;
      if (stateToLoad && Object.keys(stateToLoad).length > 0) {
        try {
          Blockly.serialization.workspaces.load(stateToLoad, workspace);
        } catch {
          // Ignore malformed saved state
        }
      }

      const handleWorkspaceEvent = (event: Blockly.Events.Abstract) => {
        if (event.isUiEvent) return;
        emitChange();
      };
      workspace.addChangeListener(handleWorkspaceEvent);

      emitChange();

      let rafId = 0;
      const observer = new ResizeObserver(() => {
        Blockly.svgResize(workspace);
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          Blockly.svgResize(workspace);
        });
      });
      observer.observe(container);

      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
        workspace.removeChangeListener(handleWorkspaceEvent);
        savedStateRef.current = Blockly.serialization.workspaces.save(workspace) as Record<
          string,
          unknown
        >;
        workspace.dispose();
        workspaceRef.current = null;
      };
    }, [language]);

    // Recalculate Blockly SVG metrics immediately whenever pane layout or viewMode changes
    useEffect(() => {
      const ws = workspaceRef.current;
      if (!ws) return;
      Blockly.svgResize(ws);
      const raf = requestAnimationFrame(() => {
        Blockly.svgResize(ws);
      });
      const timer = window.setTimeout(() => {
        Blockly.svgResize(ws);
      }, 50);
      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(timer);
      };
    }, [layoutKey]);

    // Refresh code & dropdown labels when active board changes
    useEffect(() => {
      const ws = workspaceRef.current;
      if (!ws) return;
      const currentState = Blockly.serialization.workspaces.save(ws);
      ws.clear();
      Blockly.serialization.workspaces.load(currentState, ws);
      emitChange();
    }, [board.id]);

    return <div ref={containerRef} className="relative h-full w-full overflow-hidden" />;
  },
);
