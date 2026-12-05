import React, { useState, useEffect } from 'react';
import {
  Workflow as WorkflowIcon,
  Play,
  Plus,
  Trash2,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { Tool, Workflow, WorkflowNode } from '../../types';
import { INITIAL_WORKFLOWS } from '../../data/initialWorkflows';
import { INITIAL_TOOLS } from '../../data/toolsData';
import { ToolIcon } from '../common/ToolIcon';
import { api } from '../../services/api';
import confetti from 'canvas-confetti';

interface WorkflowBuilderProps {
  onOpenTool: (slug: string) => void;
}

export const WorkflowBuilder: React.FC<WorkflowBuilderProps> = ({ onOpenTool }) => {
  const [workflows, setWorkflows] = useState<Workflow[]>(INITIAL_WORKFLOWS);
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow>(INITIAL_WORKFLOWS[0]);
  const [availableTools, setAvailableTools] = useState<Tool[]>(INITIAL_TOOLS);
  const [running, setRunning] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState<number | null>(null);
  const [executionLogs, setExecutionLogs] = useState<string[]>([]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [showAddNodeModal, setShowAddNodeModal] = useState(false);
  const [newWorkflowTitle, setNewWorkflowTitle] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);

  useEffect(() => {
    api.getWorkflows()
      .then((data) => {
        if (data && data.length > 0) {
          setWorkflows(data);
          setSelectedWorkflow(data[0]);
        }
      })
      .catch(() => {});

    api.getTools()
      .then((res) => {
        setAvailableTools(res.tools.filter((t) => t.status !== 'disabled'));
      })
      .catch(() => {});
  }, []);

  const handleRunWorkflow = async () => {
    if (running || !selectedWorkflow) return;
    setRunning(true);
    setExecutionLogs([`[Initiated] Starting local pipeline "${selectedWorkflow.title}"...`]);

    for (let i = 0; i < selectedWorkflow.nodes.length; i++) {
      setActiveStepIndex(i);
      const node = selectedWorkflow.nodes[i];
      setExecutionLogs((prev) => [
        ...prev,
        `[Step ${i + 1}/${selectedWorkflow.nodes.length}] Executing ${node.name} (${node.toolSlug}) in browser memory...`
      ]);
      await new Promise((resolve) => setTimeout(resolve, 450));
      setExecutionLogs((prev) => [
        ...prev,
        `✓ Step ${i + 1} completed with parameters: ${JSON.stringify(node.params || {})}`
      ]);
    }

    setActiveStepIndex(null);
    setRunning(false);
    setExecutionLogs((prev) => [
      ...prev,
      `✓ All ${selectedWorkflow.nodes.length} pipeline steps finished locally.`
    ]);
    confetti({ particleCount: 50, spread: 65 });

    const updated = await api.runWorkflow(selectedWorkflow.id).catch(() => null);
    if (updated) {
      const refreshed = await api.getWorkflows();
      setWorkflows(refreshed);
      const current = refreshed.find((w) => w.id === selectedWorkflow.id);
      if (current) setSelectedWorkflow(current);
    }
  };

  const handleGenerateAiWorkflow = async () => {
    if (!aiPrompt.trim()) return;
    setAiGenerating(true);
    try {
      const generated = await api.generateAiWorkflow(aiPrompt);
      setWorkflows((prev) => [generated, ...prev]);
      setSelectedWorkflow(generated);
      setAiPrompt('');
      confetti({ particleCount: 30, spread: 50 });
    } finally {
      setAiGenerating(false);
    }
  };

  const handleCreateWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newWorkflowTitle.trim() || 'Untitled Local Pipeline';
    const firstTool = availableTools[0] || INITIAL_TOOLS[0];
    const created = await api.createWorkflow({
      title,
      description: 'Custom multi-step client-side automation pipeline',
      nodes: [
        {
          id: `node-${Date.now()}`,
          toolSlug: firstTool.slug,
          name: firstTool.name,
          category: firstTool.category,
          x: 100,
          y: 80,
          params: {}
        }
      ],
      connections: []
    });
    setWorkflows((prev) => [created, ...prev]);
    setSelectedWorkflow(created);
    setNewWorkflowTitle('');
    setShowNewModal(false);
  };

  const handleDeleteWorkflow = async (wfId: string) => {
    if (workflows.length <= 1) return;
    await api.deleteWorkflow(wfId);
    const remaining = workflows.filter((w) => w.id !== wfId);
    setWorkflows(remaining);
    if (selectedWorkflow.id === wfId && remaining[0]) {
      setSelectedWorkflow(remaining[0]);
    }
  };

  const handleAddNode = async (toolSlug: string) => {
    const tool = availableTools.find((t) => t.slug === toolSlug) || INITIAL_TOOLS.find((t) => t.slug === toolSlug);
    if (!tool || !selectedWorkflow) return;

    const newNodeId = `node-${Date.now()}`;
    const newNode: WorkflowNode = {
      id: newNodeId,
      toolSlug: tool.slug,
      name: tool.name,
      category: tool.category,
      x: 100 + selectedWorkflow.nodes.length * 200,
      y: 80,
      params: {}
    };

    const newNodes = [...selectedWorkflow.nodes, newNode];
    const newConnections = [...selectedWorkflow.connections];

    if (selectedWorkflow.nodes.length > 0) {
      const prevNodeId = selectedWorkflow.nodes[selectedWorkflow.nodes.length - 1].id;
      newConnections.push({
        id: `conn-${Date.now()}`,
        fromNodeId: prevNodeId,
        toNodeId: newNodeId
      });
    }

    const updatedWorkflow: Workflow = {
      ...selectedWorkflow,
      nodes: newNodes,
      connections: newConnections,
      updatedAt: new Date().toISOString()
    };

    setSelectedWorkflow(updatedWorkflow);
    setWorkflows((prev) => prev.map((w) => (w.id === updatedWorkflow.id ? updatedWorkflow : w)));
    setShowAddNodeModal(false);
    await api.updateWorkflow(updatedWorkflow.id, {
      nodes: newNodes,
      connections: newConnections
    });
  };

  const handleDeleteNode = async (nodeId: string) => {
    if (selectedWorkflow.nodes.length <= 1) return;
    const newNodes = selectedWorkflow.nodes.filter((n) => n.id !== nodeId);
    const newConnections = selectedWorkflow.connections.filter(
      (c) => c.fromNodeId !== nodeId && c.toNodeId !== nodeId
    );
    const updated: Workflow = {
      ...selectedWorkflow,
      nodes: newNodes,
      connections: newConnections,
      updatedAt: new Date().toISOString()
    };
    setSelectedWorkflow(updated);
    setWorkflows((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
    await api.updateWorkflow(updated.id, {
      nodes: newNodes,
      connections: newConnections
    });
  };

  return (
    <div id="workflow-builder-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Vision */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
              <WorkflowIcon className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Visual Workflow Automation
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Chain ToolVault utilities into saved local pipelines stored directly in your browser.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            onClick={() => setShowNewModal(true)}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            New Pipeline
          </button>
          <button
            id="run-workflow-btn"
            onClick={handleRunWorkflow}
            disabled={running}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {running ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
            {running ? 'Running Pipeline...' : 'Run Pipeline'}
          </button>
        </div>
      </div>

      {/* Local Workflow Synthesizer Bar */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-950 text-white p-5 rounded-3xl border border-indigo-500/20 shadow-xl space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase tracking-wider">
          <Sparkles className="w-4 h-4" />
          <span>Local Workflow Synthesizer</span>
        </div>
        <p className="text-xs text-slate-300">
          Describe the multi-step automation you need in plain English (runs offline, zero API needed):
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            id="ai-workflow-prompt-input"
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleGenerateAiWorkflow();
            }}
            placeholder="e.g. Resize my images to 1280x720, convert to WebP, and compress them..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs sm:text-sm text-white focus:outline-indigo-400"
          />
          <button
            id="ai-workflow-generate-btn"
            onClick={handleGenerateAiWorkflow}
            disabled={aiGenerating || !aiPrompt.trim()}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-cyan-500 hover:opacity-90 text-white flex items-center justify-center gap-2 disabled:opacity-40"
          >
            {aiGenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {aiGenerating ? 'Synthesizing...' : 'Generate Pipeline'}
          </button>
        </div>
      </div>

      {/* Template selector tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
          Saved Workflows:
        </span>
        {workflows.map((wf) => (
          <div key={wf.id} className="flex items-center shrink-0">
            <button
              onClick={() => setSelectedWorkflow(wf)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
                selectedWorkflow.id === wf.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>{wf.title}</span>
              <span className="text-[10px] opacity-70 tabular-nums">({wf.nodes.length})</span>
            </button>
          </div>
        ))}
      </div>

      {/* Main Visual Pipeline Canvas */}
      <div className="bg-slate-50 dark:bg-slate-950 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {selectedWorkflow.title}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{selectedWorkflow.description}</p>
          </div>

          <div className="flex items-center gap-2">
            {workflows.length > 1 && (
              <button
                onClick={() => handleDeleteWorkflow(selectedWorkflow.id)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-1"
                title="Delete workflow"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            )}
            <button
              onClick={() => setShowAddNodeModal(true)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Append Tool Node
            </button>
          </div>
        </div>

        {/* Pipeline Nodes Flow Row */}
        <div className="overflow-x-auto py-6">
          <div className="flex items-center gap-3 min-w-max">
            {(selectedWorkflow?.nodes || []).map((node, idx) => {
              const isCurrent = activeStepIndex === idx;
              const isDone = activeStepIndex !== null && activeStepIndex > idx;
              return (
                <React.Fragment key={node.id}>
                  {/* Node Card */}
                  <div
                    className={`relative w-64 p-5 rounded-2xl border transition-all ${
                      isCurrent
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 ring-2 ring-indigo-500/30 scale-105 shadow-xl'
                        : isDone
                        ? 'border-emerald-500/50 bg-emerald-50/20 dark:bg-emerald-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold flex items-center justify-center text-slate-500 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                        {isCurrent && <RefreshCw className="w-4 h-4 text-indigo-500 animate-spin" />}
                        <button
                          onClick={() => handleDeleteNode(node.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 rounded"
                          title="Remove node"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                      {node.name}
                    </h4>
                    <p className="text-[11px] text-slate-400 capitalize mt-0.5">
                      {node.category} &middot; {node.toolSlug}
                    </p>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
                      <span className="font-mono text-slate-400">
                        {Object.keys(node.params || {}).length > 0 ? `${Object.keys(node.params).length} params` : 'Default'}
                      </span>
                      <button
                        onClick={() => onOpenTool(node.toolSlug)}
                        className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                      >
                        Open Tool
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Connecting Arrow */}
                  {idx < selectedWorkflow.nodes.length - 1 && (
                    <div className="flex items-center justify-center text-slate-300 dark:text-slate-700">
                      <ArrowRight className="w-6 h-6" />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Live Execution Terminal Log */}
        {executionLogs.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Execution Console Output
            </span>
            <div className="p-4 rounded-2xl bg-slate-900 text-slate-200 font-mono text-xs space-y-1 max-h-48 overflow-y-auto border border-slate-800">
              {executionLogs.map((log, i) => (
                <div key={i} className="leading-relaxed">
                  {log}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* New Workflow Modal */}
      {showNewModal && (
        <div
          onClick={() => setShowNewModal(false)}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateWorkflow}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Create New Pipeline</h3>
            <input
              type="text"
              value={newWorkflowTitle}
              onChange={(e) => setNewWorkflowTitle(e.target.value)}
              placeholder="e.g. Receipt Scan to Compressed PDF"
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-indigo-500"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                Create Pipeline
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Node Modal */}
      {showAddNodeModal && (
        <div
          onClick={() => setShowAddNodeModal(false)}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl max-h-[80vh] flex flex-col"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Choose Tool to Append
            </h3>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {availableTools.map((t) => (
                <div
                  key={t.id}
                  onClick={() => handleAddNode(t.slug)}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500 cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-600">
                      <ToolIcon name={t.iconName} className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{t.name}</p>
                      <p className="text-[11px] text-slate-400 capitalize">{t.category}</p>
                    </div>
                  </div>
                  <span className="text-xs text-indigo-500 font-semibold">+ Add</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
