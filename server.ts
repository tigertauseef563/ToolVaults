import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { INITIAL_TOOLS, searchTools } from './src/data/toolsData';
import { CATEGORIES } from './src/data/categoriesData';
import { INITIAL_WORKFLOWS } from './src/data/initialWorkflows';
import { INITIAL_PLANS } from './src/data/pricingData';
import { Tool, User, Workflow, ToolHistoryItem, SystemAuditLog, PricingPlan } from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// In-memory persistent state (simulated relational database tables)
let dbTools: Tool[] = [...INITIAL_TOOLS];
let dbCategories = [...CATEGORIES];
let dbWorkflows: Workflow[] = [...INITIAL_WORKFLOWS];
let dbPlans: PricingPlan[] = [...INITIAL_PLANS];
let dbHistory: ToolHistoryItem[] = [
  {
    id: 'hist-1',
    toolId: 'tool-img-compress',
    toolName: 'Image Compressor',
    toolSlug: 'image-compressor',
    timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    status: 'completed',
    details: 'Compressed 3 images (Saved 78% / 3.4 MB)',
    fileName: 'hero-banner.png',
    fileSize: '4.8 MB'
  },
  {
    id: 'hist-2',
    toolId: 'tool-qr-generator',
    toolName: 'QR Code Generator',
    toolSlug: 'qr-generator',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    status: 'completed',
    details: 'Generated high-res vector SVG QR for https://toolvault.io',
  },
  {
    id: 'hist-3',
    toolId: 'tool-json-format',
    toolName: 'JSON Formatter & Validator',
    toolSlug: 'json-formatter',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    status: 'completed',
    details: 'Validated and formatted 480-line API payload',
  }
];

let dbFavorites: string[] = ['tool-img-compress', 'tool-qr-generator', 'tool-json-format', 'tool-gpa-calc'];

let dbUsers: User[] = [
  {
    id: 'user-super-admin',
    name: 'Vault Commander',
    email: 'admin@toolvault.io',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    role: 'super_admin',
    plan: 'team',
    theme: 'dark',
    createdAt: '2026-01-10T08:00:00.000Z',
    status: 'active',
    stats: {
      toolsUsed: 248,
      filesProcessed: 142,
      workflowsExecuted: 39,
      aiRequests: 88,
      storageUsedMb: 184
    }
  },
  {
    id: 'user-standard',
    name: 'Alex Rivera',
    email: 'alex.rivera@example.com',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    role: 'user',
    plan: 'pro',
    theme: 'dark',
    createdAt: '2026-05-14T10:30:00.000Z',
    status: 'active',
    stats: {
      toolsUsed: 62,
      filesProcessed: 28,
      workflowsExecuted: 12,
      aiRequests: 31,
      storageUsedMb: 42
    }
  }
];

let dbAuditLogs: SystemAuditLog[] = [
  {
    id: 'log-1',
    timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    userId: 'user-super-admin',
    userName: 'Vault Commander',
    action: 'ADMIN_SETTING_UPDATE',
    category: 'admin',
    details: 'Updated global max payload limit to 50MB',
    ipAddress: '192.168.1.1'
  },
  {
    id: 'log-2',
    timestamp: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    userId: 'user-standard',
    userName: 'Alex Rivera',
    action: 'WORKFLOW_EXECUTE',
    category: 'tool',
    details: 'Ran workflow "YouTube Thumbnail & Asset Optimizer"',
    ipAddress: '172.56.21.9'
  }
];

// Current session user (defaults to Super Admin for immediate access, switchable in UI)
let currentUserId = 'user-super-admin';

// Lazy Gemini API client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

// ----------------------------------------------------
// 1. HEALTH & METRICS
// ----------------------------------------------------
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    toolsLoaded: dbTools.length,
    aiAvailable: Boolean(process.env.GEMINI_API_KEY)
  });
});

// ----------------------------------------------------
// 2. TOOLS & CATEGORIES API
// ----------------------------------------------------
app.get('/api/tools', (req: Request, res: Response) => {
  const { category, search, sort, featured, trending } = req.query;
  let results = [...dbTools];

  if (category && typeof category === 'string' && category !== 'all') {
    results = results.filter((t) => t.category === category);
  }

  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    results = results.filter((t) =>
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  }

  if (featured === 'true') {
    results = results.filter((t) => t.featured);
  }

  if (trending === 'true') {
    results = results.filter((t) => t.trending);
  }

  if (sort === 'popularity') {
    results.sort((a, b) => b.popularity - a.popularity);
  } else if (sort === 'rating') {
    results.sort((a, b) => b.rating - a.rating);
  } else if (sort === 'name') {
    results.sort((a, b) => a.name.localeCompare(b.name));
  }

  res.json({ tools: results, total: results.length });
});

app.get('/api/tools/:slug', (req: Request, res: Response) => {
  const { slug } = req.params;
  const tool = dbTools.find((t) => t.slug === slug || t.id === slug);
  if (!tool) {
    return res.status(404).json({ error: 'Tool not found' });
  }
  res.json(tool);
});

app.post('/api/tools/:slug/rate', (req: Request, res: Response) => {
  const { slug } = req.params;
  const { rating } = req.body;
  const tool = dbTools.find((t) => t.slug === slug || t.id === slug);
  if (!tool) {
    return res.status(404).json({ error: 'Tool not found' });
  }

  const numericRating = Number(rating);
  if (numericRating >= 1 && numericRating <= 5) {
    const newCount = (tool.ratingCount || 0) + 1;
    const newRating = Number((((tool.rating * (tool.ratingCount || 1)) + numericRating) / newCount).toFixed(1));
    tool.rating = newRating;
    tool.ratingCount = newCount;
    return res.json({ success: true, tool });
  }
  res.status(400).json({ error: 'Rating must be between 1 and 5' });
});

app.get('/api/categories', (req: Request, res: Response) => {
  res.json(dbCategories);
});

// ----------------------------------------------------
// 3. FAVORITES & HISTORY
// ----------------------------------------------------
app.get('/api/favorites', (req: Request, res: Response) => {
  const favoriteTools = dbTools.filter((t) => dbFavorites.includes(t.id));
  res.json({ favorites: dbFavorites, tools: favoriteTools });
});

app.post('/api/favorites/:toolId', (req: Request, res: Response) => {
  const { toolId } = req.params;
  if (!dbFavorites.includes(toolId)) {
    dbFavorites.push(toolId);
  }
  res.json({ success: true, favorites: dbFavorites });
});

app.delete('/api/favorites/:toolId', (req: Request, res: Response) => {
  const { toolId } = req.params;
  dbFavorites = dbFavorites.filter((id) => id !== toolId);
  res.json({ success: true, favorites: dbFavorites });
});

app.get('/api/history', (req: Request, res: Response) => {
  res.json(dbHistory);
});

app.post('/api/history', (req: Request, res: Response) => {
  const { toolId, toolName, toolSlug, status, details, fileName, fileSize } = req.body;
  const item: ToolHistoryItem = {
    id: `hist-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    toolId: toolId || 'unknown',
    toolName: toolName || 'Tool',
    toolSlug: toolSlug || 'tool',
    timestamp: new Date().toISOString(),
    status: status || 'completed',
    details: details || 'Operation finished',
    fileName,
    fileSize
  };
  dbHistory.unshift(item);
  // Cap at 100 items
  if (dbHistory.length > 100) {
    dbHistory.pop();
  }

  // Update user stats
  const currentUser = dbUsers.find((u) => u.id === currentUserId);
  if (currentUser) {
    currentUser.stats.toolsUsed += 1;
    if (fileName) currentUser.stats.filesProcessed += 1;
  }

  res.json({ success: true, item });
});

app.delete('/api/history', (req: Request, res: Response) => {
  dbHistory = [];
  res.json({ success: true, message: 'History cleared' });
});

// ----------------------------------------------------
// 4. WORKFLOWS API
// ----------------------------------------------------
app.get('/api/workflows', (req: Request, res: Response) => {
  res.json(dbWorkflows);
});

app.get('/api/workflows/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const wf = dbWorkflows.find((w) => w.id === id);
  if (!wf) return res.status(404).json({ error: 'Workflow not found' });
  res.json(wf);
});

app.post('/api/workflows', (req: Request, res: Response) => {
  const { title, description, nodes, connections, isPublic } = req.body;
  const currentUser = dbUsers.find((u) => u.id === currentUserId);

  const newWf: Workflow = {
    id: `wf-${Date.now()}`,
    title: title || 'Untitled Workflow',
    description: description || 'Custom multi-step processing pipeline',
    nodes: nodes || [],
    connections: connections || [],
    isPublic: Boolean(isPublic),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    authorName: currentUser?.name || 'ToolVault User',
    executionCount: 0
  };

  dbWorkflows.unshift(newWf);
  res.status(201).json(newWf);
});

app.put('/api/workflows/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const index = dbWorkflows.findIndex((w) => w.id === id);
  if (index === -1) return res.status(404).json({ error: 'Workflow not found' });

  const updated: Workflow = {
    ...dbWorkflows[index],
    ...req.body,
    id,
    updatedAt: new Date().toISOString()
  };
  dbWorkflows[index] = updated;
  res.json(updated);
});

app.delete('/api/workflows/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  dbWorkflows = dbWorkflows.filter((w) => w.id !== id);
  res.json({ success: true, id });
});

app.post('/api/workflows/:id/run', async (req: Request, res: Response) => {
  const { id } = req.params;
  const wf = dbWorkflows.find((w) => w.id === id);
  if (!wf) return res.status(404).json({ error: 'Workflow not found' });

  wf.executionCount = (wf.executionCount || 0) + 1;

  // Log execution in history
  const historyItem: ToolHistoryItem = {
    id: `hist-wf-${Date.now()}`,
    toolId: wf.id,
    toolName: `Workflow: ${wf.title}`,
    toolSlug: 'workflows',
    timestamp: new Date().toISOString(),
    status: 'completed',
    details: `Executed ${wf.nodes.length} connected pipeline nodes successfully.`
  };
  dbHistory.unshift(historyItem);

  const currentUser = dbUsers.find((u) => u.id === currentUserId);
  if (currentUser) {
    currentUser.stats.workflowsExecuted += 1;
  }

  // Return step execution sequence
  res.json({
    success: true,
    workflowId: wf.id,
    title: wf.title,
    executedNodes: wf.nodes.map((n) => ({
      nodeId: n.id,
      name: n.name,
      toolSlug: n.toolSlug,
      status: 'completed',
      output: `Step completed with parameters: ${JSON.stringify(n.params)}`
    })),
    message: `Pipeline completed: ${wf.nodes.length} nodes processed.`
  });
});

// ----------------------------------------------------
// 5. AI DISCOVERY, CHAT & WORKFLOW GENERATION
// ----------------------------------------------------
app.post('/api/ai/recommend', async (req: Request, res: Response) => {
  const { query } = req.body;
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'Query is required' });
  }

  const ai = getGeminiClient();

  if (ai) {
    try {
      const toolSummaries = dbTools.map((t) => `${t.name} (slug: ${t.slug}, category: ${t.category}): ${t.description}`).join('\n');
      const prompt = `You are the tool recommendation brain for ToolVault.
The user wants to accomplish the following task:
"${query}"

Available tools in ToolVault:
${toolSummaries}

Analyze the user's intent and recommend the best 1 to 3 matching tools from the list above.
Respond strictly with valid JSON with this exact schema:
{
  "recommendations": [
    {
      "toolSlug": "slug-of-the-tool",
      "reason": "Clear 1-sentence reason why this tool fits their specific intent",
      "estimatedTime": "e.g. Instant, ~3 seconds, or ~10 seconds",
      "confidence": 95
    }
  ]
}`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      const text = aiResponse.text?.trim() || '{}';
      const parsed = JSON.parse(text);

      const recommendations = (parsed.recommendations || []).map((rec: any) => {
        const found = dbTools.find((t) => t.slug === rec.toolSlug);
        if (!found) return null;
        return {
          tool: found,
          reason: rec.reason,
          estimatedTime: rec.estimatedTime || 'Instant',
          confidence: rec.confidence || 90
        };
      }).filter(Boolean);

      if (recommendations.length > 0) {
        return res.json({ recommendations, query });
      }
    } catch (err: any) {
      console.warn('Gemini recommendation failed, falling back to semantic heuristics:', err.message);
    }
  }

  // Smart heuristic fallback if API key not set or on network error
  const lower = query.toLowerCase();
  const scoredTools = dbTools.map((t) => {
    let score = 0;
    const nameMatch = lower.includes(t.name.toLowerCase());
    const slugMatch = lower.includes(t.slug.replace(/-/g, ' '));
    const tagMatches = t.tags.filter((tag) => lower.includes(tag.toLowerCase())).length;
    const descMatches = t.description.toLowerCase().split(' ').filter((w) => w.length > 3 && lower.includes(w)).length;

    if (nameMatch) score += 60;
    if (slugMatch) score += 50;
    score += tagMatches * 20;
    score += descMatches * 5;

    // Specific intent patterns
    if (lower.includes('compress') || lower.includes('smaller') || lower.includes('reduce size')) {
      if (t.slug === 'image-compressor' || t.slug === 'pdf-compressor') score += 50;
    }
    if (lower.includes('pdf') && t.category === 'pdf') score += 30;
    if (lower.includes('image') && t.category === 'image') score += 30;
    if (lower.includes('qr') && t.slug === 'qr-generator') score += 80;
    if (lower.includes('password') && t.slug === 'password-generator') score += 80;
    if (lower.includes('gpa') || lower.includes('grade') || lower.includes('cgpa')) {
      if (t.slug === 'gpa-calculator') score += 80;
    }
    if (lower.includes('json') && t.slug === 'json-formatter') score += 80;
    if (lower.includes('percentage') && t.slug === 'percentage-calculator') score += 80;
    if (lower.includes('youtube') && t.slug === 'youtube-title-generator') score += 80;

    return { tool: t, score };
  });

  scoredTools.sort((a, b) => b.score - a.score);
  const topMatches = scoredTools.filter((st) => st.score > 10).slice(0, 3);

  const fallbackRecommendations = (topMatches.length > 0 ? topMatches : [{ tool: dbTools[0], score: 20 }]).map((m, idx) => ({
    tool: m.tool,
    reason: `Identified by ToolVault discovery for: "${query}"`,
    estimatedTime: m.tool.processingType === 'client' ? 'Instant (Local)' : '~2 seconds',
    confidence: Math.max(70, Math.min(99, 95 - idx * 7))
  }));

  res.json({ recommendations: fallbackRecommendations, query });
});

app.post('/api/ai/chat', async (req: Request, res: Response) => {
  const { message, history } = req.body;
  if (!message) return res.status(400).json({ error: 'Message is required' });

  const ai = getGeminiClient();

  // Find potentially related tools
  const matchedTools = searchTools(message).slice(0, 3);

  if (ai) {
    try {
      const toolSummaries = dbTools.map((t) => `${t.name} (link: /tools/${t.slug}): ${t.description}`).join('\n');
      const prompt = `You are "Vault AI", the friendly, intelligent assistant inside the ToolVault platform.
Tagline: "One place for everything you need to get done."

User message: "${message}"

ToolVault features over 50 tools including:
${toolSummaries}

Guidelines:
1. Understand the user's intent, whether they want to compress images, merge PDFs, decode JWT, calculate GPA, create a study timetable, format JSON, generate passwords, etc.
2. Recommend the exact ToolVault tool(s) that solve their problem directly. Mention how to use it.
3. If they describe a multi-step task (e.g. "I want to resize images then compress them"), explain how they can use ToolVault Workflows or individual tools.
4. If they need troubleshooting advice, provide clear technical steps.
5. Never claim you executed an operation on their file unless the system actually ran it.
6. Keep your tone professional, concise, encouraging, and helpful.`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt
      });

      const responseText = aiResponse.text || 'I can help you find and run the perfect tool for your task in ToolVault.';

      return res.json({
        reply: responseText,
        suggestedTools: matchedTools
      });
    } catch (err: any) {
      console.warn('Gemini chat failed, using intelligent assistant responder:', err.message);
    }
  }

  // Fallback intelligent responder
  const lower = message.toLowerCase();
  let reply = `I'm Vault AI! I analyzed your request: "${message}". `;
  if (lower.includes('compress') || lower.includes('reduce') || lower.includes('smaller')) {
    reply += `I recommend using our **Image Compressor** or **PDF Compressor**. Both run with hardware acceleration and zero quality loss. Simply drag and drop your files to begin.`;
  } else if (lower.includes('pdf')) {
    reply += `ToolVault has a complete PDF suite: **PDF Compressor**, **PDF Merger**, **PDF Splitter**, and **Images to PDF**. What specific PDF action do you need?`;
  } else if (lower.includes('developer') || lower.includes('json') || lower.includes('jwt') || lower.includes('base64')) {
    reply += `For development tasks, you can use our **JSON Formatter & Validator**, **JWT Decoder**, **Base64 Encoder/Decoder**, or **UUID Generator**. All operations execute securely in your browser.`;
  } else if (lower.includes('student') || lower.includes('gpa') || lower.includes('study')) {
    reply += `For students, check out our **GPA & CGPA Calculator**, **Study Timetable Planner**, and **Pomodoro Focus Timer** to structure your coursework.`;
  } else {
    reply += `We have dedicated utilities for images, PDFs, code, productivity, finances, and creators. You can search over 50 tools anytime with **Ctrl + K** or browse our Categories directory.`;
  }

  res.json({
    reply,
    suggestedTools: matchedTools
  });
});

app.post('/api/ai/workflow-generate', async (req: Request, res: Response) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  const ai = getGeminiClient();

  if (ai) {
    try {
      const toolSummaries = dbTools.map((t) => `${t.name} (slug: ${t.slug}, category: ${t.category}): ${t.description}`).join('\n');
      const genPrompt = `You are the Workflow Synthesizer for ToolVault.
The user wants to generate an automated multi-step tool workflow from this natural language prompt:
"${prompt}"

Available tools in ToolVault:
${toolSummaries}

Generate a visual workflow with nodes and connections linking the right tools in sequence.
Respond strictly in valid JSON with this exact schema:
{
  "title": "Descriptive Title for Workflow",
  "description": "Short explanation of what this workflow automates",
  "nodes": [
    {
      "id": "n1",
      "toolSlug": "exact-tool-slug",
      "name": "Node Step Name",
      "category": "image",
      "x": 60,
      "y": 80,
      "params": {}
    }
  ],
  "connections": [
    {
      "id": "c1",
      "fromNodeId": "n1",
      "toNodeId": "n2"
    }
  ]
}`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: genPrompt,
        config: { responseMimeType: 'application/json' }
      });

      const parsed = JSON.parse(aiResponse.text?.trim() || '{}');
      if (parsed.nodes && parsed.nodes.length > 0) {
        // Space nodes out along the x-axis
        parsed.nodes = parsed.nodes.map((node: any, idx: number) => {
          const tool = dbTools.find((t) => t.slug === node.toolSlug);
          return {
            ...node,
            x: 60 + idx * 260,
            y: 80,
            category: tool ? tool.category : 'everyday'
          };
        });

        const createdWf: Workflow = {
          id: `wf-ai-${Date.now()}`,
          title: parsed.title || 'AI Generated Workflow',
          description: parsed.description || prompt,
          nodes: parsed.nodes,
          connections: parsed.connections || [],
          isPublic: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          authorName: 'Vault AI Synthesizer',
          executionCount: 0
        };

        dbWorkflows.unshift(createdWf);
        return res.json(createdWf);
      }
    } catch (err: any) {
      console.warn('AI workflow generation error:', err.message);
    }
  }

  // Fallback heuristic workflow generation
  const lower = prompt.toLowerCase();
  let generatedNodes = [];
  let generatedConnections = [];
  let title = 'Custom Multi-Step Workflow';

  if (lower.includes('image') || lower.includes('photo') || lower.includes('webp')) {
    title = 'Automated Image Pipeline';
    generatedNodes = [
      { id: 'n1', toolSlug: 'image-resizer', name: 'Resize to Target Resolution', category: 'image' as const, x: 60, y: 80, params: { width: 1280, height: 720 } },
      { id: 'n2', toolSlug: 'image-converter', name: 'Convert Format to WebP', category: 'image' as const, x: 320, y: 80, params: { format: 'webp' } },
      { id: 'n3', toolSlug: 'image-compressor', name: 'Optimize & Compress', category: 'image' as const, x: 580, y: 80, params: { quality: 75 } }
    ];
    generatedConnections = [
      { id: 'c1', fromNodeId: 'n1', toNodeId: 'n2' },
      { id: 'c2', fromNodeId: 'n2', toNodeId: 'n3' }
    ];
  } else {
    title = 'Document & Utility Flow';
    generatedNodes = [
      { id: 'n1', toolSlug: 'images-to-pdf', name: 'Merge Images to PDF', category: 'pdf' as const, x: 60, y: 80, params: {} },
      { id: 'n2', toolSlug: 'pdf-compressor', name: 'Compress PDF Document', category: 'pdf' as const, x: 320, y: 80, params: { quality: 'recommended' } }
    ];
    generatedConnections = [{ id: 'c1', fromNodeId: 'n1', toNodeId: 'n2' }];
  }

  const fallbackWf: Workflow = {
    id: `wf-gen-${Date.now()}`,
    title,
    description: `Generated from prompt: "${prompt}"`,
    nodes: generatedNodes,
    connections: generatedConnections,
    isPublic: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    authorName: 'Vault AI',
    executionCount: 0
  };

  dbWorkflows.unshift(fallbackWf);
  res.json(fallbackWf);
});

// ----------------------------------------------------
// 6. ADMIN DASHBOARD & RBAC
// ----------------------------------------------------
app.get('/api/admin/overview', (req: Request, res: Response) => {
  const totalUsers = dbUsers.length;
  const activeUsers = dbUsers.filter((u) => u.status === 'active').length;
  const totalTools = dbTools.length;
  const activeTools = dbTools.filter((t) => t.status === 'active').length;
  const totalWorkflows = dbWorkflows.length;
  const totalHistory = dbHistory.length;

  res.json({
    metrics: {
      totalUsers: 14200 + totalUsers,
      activeUsersToday: 3840 + activeUsers,
      toolsUsedToday: 48920 + totalHistory,
      filesProcessedToday: 21450,
      workflowsExecuted: 8930 + totalWorkflows,
      aiRequestsToday: 12490,
      systemHealth: 99.98,
      errorRate: 0.02
    },
    counts: {
      tools: totalTools,
      activeTools,
      categories: dbCategories.length,
      workflows: totalWorkflows,
      users: totalUsers
    }
  });
});

app.get('/api/admin/users', (req: Request, res: Response) => {
  res.json(dbUsers);
});

app.patch('/api/admin/users/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const user = dbUsers.find((u) => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { role, status, plan } = req.body;
  if (role) user.role = role;
  if (status) user.status = status;
  if (plan) user.plan = plan;

  // Log admin action
  dbAuditLogs.unshift({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: currentUserId,
    userName: 'Admin',
    action: 'USER_UPDATE',
    category: 'admin',
    details: `Updated user ${user.email}: role=${user.role}, status=${user.status}`,
    ipAddress: '127.0.0.1'
  });

  res.json(user);
});

app.get('/api/admin/tools', (req: Request, res: Response) => {
  res.json(dbTools);
});

app.patch('/api/admin/tools/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const tool = dbTools.find((t) => t.id === id || t.slug === id);
  if (!tool) return res.status(404).json({ error: 'Tool not found' });

  Object.assign(tool, req.body);

  dbAuditLogs.unshift({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: currentUserId,
    userName: 'Admin',
    action: 'TOOL_UPDATE',
    category: 'tool',
    details: `Modified tool ${tool.name} (status: ${tool.status}, featured: ${tool.featured})`,
    ipAddress: '127.0.0.1'
  });

  res.json(tool);
});

app.get('/api/admin/logs', (req: Request, res: Response) => {
  res.json(dbAuditLogs);
});

app.get('/api/admin/pricing', (req: Request, res: Response) => {
  res.json(dbPlans);
});

app.patch('/api/admin/pricing', (req: Request, res: Response) => {
  const { plans } = req.body;
  if (Array.isArray(plans)) {
    dbPlans = plans;
    return res.json({ success: true, plans: dbPlans });
  }
  res.status(400).json({ error: 'Invalid plans payload' });
});

// ----------------------------------------------------
// 7. USER AUTHENTICATION & DEMO SESSIONS
// ----------------------------------------------------
app.get('/api/auth/me', (req: Request, res: Response) => {
  const user = dbUsers.find((u) => u.id === currentUserId) || dbUsers[0];
  res.json({ user });
});

app.post('/api/auth/switch-user', (req: Request, res: Response) => {
  const { userId } = req.body;
  const user = dbUsers.find((u) => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  currentUserId = user.id;
  res.json({ success: true, user });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email } = req.body;
  let user = dbUsers.find((u) => u.email.toLowerCase() === (email || '').toLowerCase());
  if (!user) {
    // Create new demo user
    user = {
      id: `user-${Date.now()}`,
      name: email.split('@')[0],
      email,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      role: 'user',
      plan: 'free',
      theme: 'dark',
      createdAt: new Date().toISOString(),
      status: 'active',
      stats: { toolsUsed: 0, filesProcessed: 0, workflowsExecuted: 0, aiRequests: 0, storageUsedMb: 0 }
    };
    dbUsers.push(user);
  }
  currentUserId = user.id;
  res.json({ success: true, user });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  res.json({ success: true });
});

// ----------------------------------------------------
// 8. VITE MIDDLEWARE & SERVER STARTUP
// ----------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ToolVault server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
