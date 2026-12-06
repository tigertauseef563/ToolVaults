import { Tool, Workflow, User, ToolHistoryItem, PricingPlan, AIRecommendation, SystemAuditLog, UpiPaymentRecord } from '../types';
import { INITIAL_TOOLS, isFreeTool } from '../data/toolsData';
import { CATEGORIES } from '../data/categoriesData';
import { INITIAL_WORKFLOWS } from '../data/initialWorkflows';
import { INITIAL_PLANS } from '../data/pricingData';

export const FREE_DAILY_RUN_LIMIT = 100;
export const STUDENT_PROMO_DURATION_DAYS = 30;

export interface DailyFreeUsage {
  date: string;
  used: number;
  limit: number;
  remaining: number;
  toolRuns: Record<string, number>;
}

const KEYS = {
  TOOLS: 'toolvault_db_tools',
  FAVORITES: 'toolvault_favorites',
  HISTORY: 'toolvault_history',
  WORKFLOWS: 'toolvault_db_workflows',
  USERS: 'toolvault_db_users',
  CURRENT_USER_ID: 'toolvault_current_user_id',
  LOGS: 'toolvault_db_audit_logs',
  PLANS: 'toolvault_db_plans',
  MAINTENANCE: 'toolvault_maintenance_mode',
  TICKETS: 'toolvault_support_tickets',
  CREDENTIALS: 'toolvault_db_credentials',
  PAYMENTS: 'toolvault_upi_payments',
  FREE_USAGE: 'toolvault_daily_free_usage',
  STUDENT_PROMO_USED: 'toolvault_student100_used',
};

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DEFAULT_USERS: User[] = [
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
      toolsUsed: 128,
      filesProcessed: 84,
      workflowsExecuted: 29,
      aiRequests: 54,
      storageUsedMb: 110,
    },
  },
  {
    id: 'user-student',
    name: 'Sam Carter',
    email: 'student@university.edu',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80',
    role: 'user',
    plan: 'free',
    theme: 'dark',
    createdAt: '2026-04-12T10:30:00.000Z',
    status: 'active',
    stats: {
      toolsUsed: 34,
      filesProcessed: 16,
      workflowsExecuted: 5,
      aiRequests: 14,
      storageUsedMb: 28,
    },
  },
  {
    id: 'user-developer',
    name: 'Devon Vance',
    email: 'dev@techforge.dev',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    role: 'editor',
    plan: 'pro',
    theme: 'dark',
    createdAt: '2026-05-14T10:30:00.000Z',
    status: 'active',
    stats: {
      toolsUsed: 62,
      filesProcessed: 28,
      workflowsExecuted: 12,
      aiRequests: 31,
      storageUsedMb: 42,
    },
  },
];

const DEFAULT_FAVORITES = ['tool-img-compress', 'tool-qr-generator', 'tool-json-format', 'tool-gpa-calc'];

const DEFAULT_HISTORY: ToolHistoryItem[] = [
  {
    id: 'hist-1',
    toolId: 'tool-img-compress',
    toolName: 'Image Compressor',
    toolSlug: 'image-compressor',
    timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    status: 'completed',
    details: 'Compressed 3 images (Saved 78% / 3.4 MB)',
    fileName: 'hero-banner.png',
    fileSize: '4.8 MB',
  },
  {
    id: 'hist-2',
    toolId: 'tool-qr-generator',
    toolName: 'QR Code Generator',
    toolSlug: 'qr-generator',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    status: 'completed',
    details: 'Generated scannable QR code for https://toolvault.io',
  },
  {
    id: 'hist-3',
    toolId: 'tool-json-format',
    toolName: 'JSON Formatter & Validator',
    toolSlug: 'json-formatter',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    status: 'completed',
    details: 'Validated and formatted API JSON payload',
  },
];

const DEFAULT_LOGS: SystemAuditLog[] = [
  {
    id: 'log-1',
    timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    userId: 'user-super-admin',
    userName: 'Vault Commander',
    action: 'LOCAL_ENGINE_READY',
    category: 'system',
    details: 'Initialized 100% browser-local execution mode (zero external APIs)',
    ipAddress: 'localhost',
  },
  {
    id: 'log-2',
    timestamp: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    userId: 'user-developer',
    userName: 'Devon Vance',
    action: 'WORKFLOW_EXECUTE',
    category: 'tool',
    details: 'Ran workflow "YouTube Thumbnail & Asset Optimizer"',
    ipAddress: 'localhost',
  },
];

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors in restricted browsing modes
  }
}

function getToolsStore(): Tool[] {
  const stored = readStore<Tool[] | null>(KEYS.TOOLS, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    writeStore(KEYS.TOOLS, INITIAL_TOOLS);
    return [...INITIAL_TOOLS];
  }
  // Merge any newly added tools from INITIAL_TOOLS while keeping stored status/ratings
  const map = new Map(stored.map((t) => [t.id, t]));
  return INITIAL_TOOLS.map((base) => {
    const existing = map.get(base.id);
    return existing ? { ...base, status: existing.status, trending: existing.trending, rating: existing.rating, ratingCount: existing.ratingCount } : base;
  });
}

function getUsersStore(): User[] {
  const stored = readStore<User[] | null>(KEYS.USERS, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    writeStore(KEYS.USERS, DEFAULT_USERS);
    return [...DEFAULT_USERS];
  }
  return stored;
}

function getLogsStore(): SystemAuditLog[] {
  const stored = readStore<SystemAuditLog[] | null>(KEYS.LOGS, null);
  if (!stored || !Array.isArray(stored)) {
    writeStore(KEYS.LOGS, DEFAULT_LOGS);
    return [...DEFAULT_LOGS];
  }
  return stored;
}

function appendLog(action: string, category: SystemAuditLog['category'], details: string) {
  const logs = getLogsStore();
  const userId = localStorage.getItem(KEYS.CURRENT_USER_ID) || 'guest';
  const user = userId !== 'guest' ? getUsersStore().find((u) => u.id === userId) : undefined;
  logs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    userId,
    userName: user?.name || 'Guest Visitor',
    action,
    category,
    details,
    ipAddress: 'localhost',
  });
  writeStore(KEYS.LOGS, logs.slice(0, 100));
}

// Intent synonyms for accurate offline semantic discovery
const INTENT_SYNONYMS: Record<string, string[]> = {
  compress: ['compress', 'shrink', 'smaller', 'reduce', 'optimize', 'size', 'kb', 'mb', 'heavy', 'large'],
  image: ['image', 'photo', 'picture', 'png', 'jpg', 'jpeg', 'webp', 'avatar', 'banner', 'thumbnail', 'svg', 'vector', 'filter', 'watermark', 'brightness', 'contrast'],
  pdf: ['pdf', 'document', 'pages', 'ebook', 'assignment', 'receipt', 'scan', 'invoice'],
  merge: ['merge', 'combine', 'join', 'unite', 'append'],
  split: ['split', 'extract', 'cut', 'separate', 'pages'],
  rotate: ['rotate', 'turn', 'orientation', 'flip', 'upside'],
  qr: ['qr', 'qrcode', 'wifi', 'vcard', 'upi', 'whatsapp', 'scan', 'barcode'],
  password: ['password', 'passphrase', 'pin', 'secret', 'secure', 'random'],
  json: ['json', 'csv', 'tsv', 'table', 'spreadsheet', 'format', 'pretty', 'minify', 'validate', 'api', 'payload', 'typescript'],
  gpa: ['gpa', 'cgpa', 'grade', 'semester', 'credits', 'course', 'university', 'college'],
  youtube: ['youtube', 'video', 'title', 'description', 'hook', 'ctr', 'creator', 'hashtag', 'viral'],
  finance: ['emi', 'loan', 'mortgage', 'interest', 'compound', 'discount', 'sale', 'tax', 'gst', 'cgst', 'sgst', 'igst', 'invoice', 'bill', 'investment', 'sip', 'mutual', 'currency', 'convertor', 'exchange', 'forex', 'usd', 'inr', 'eur'],
  study: ['study', 'timetable', 'pomodoro', 'focus', 'timer', 'exam', 'countdown', 'todo', 'task', 'flashcard', 'quiz', 'recall'],
  dev: ['base64', 'jwt', 'token', 'hash', 'sha256', 'sha512', 'uuid', 'regex', 'url', 'encode', 'decode', 'markdown', 'readme', 'diff', 'compare', 'sql', 'query', 'postgres', 'mysql'],
  text: ['word', 'character', 'count', 'case', 'uppercase', 'lowercase', 'titlecase', 'slug', 'markdown', 'deduplicate', 'sort', 'translate', 'translator', 'language', 'hindi', 'spanish', 'french', 'arabic'],
  health: ['bmi', 'weight', 'calorie', 'bmr', 'age', 'birthday', 'dob'],
};

function scoreToolForQuery(tool: Tool, query: string): { score: number; reason: string } {
  const lower = query.toLowerCase();
  const tokens = lower.split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  let score = 0;

  if (lower.includes(tool.name.toLowerCase())) score += 90;
  if (lower.includes(tool.slug.replace(/-/g, ' '))) score += 80;

  for (const token of tokens) {
    if (tool.name.toLowerCase().includes(token)) score += 30;
    if (tool.category.toLowerCase().includes(token)) score += 20;
    if (tool.tags.some((tg) => tg.toLowerCase().includes(token))) score += 25;
    if (tool.description.toLowerCase().includes(token)) score += 10;
  }

  // Synonym boosting
  for (const [, words] of Object.entries(INTENT_SYNONYMS)) {
    const queryHits = words.some((w) => lower.includes(w));
    if (queryHits) {
      const toolText = `${tool.name} ${tool.slug} ${tool.category} ${tool.description} ${tool.tags.join(' ')}`.toLowerCase();
      const toolHits = words.filter((w) => toolText.includes(w)).length;
      score += toolHits * 12;
    }
  }

  // High-precision intent shortcuts
  if ((lower.includes('compress') || lower.includes('smaller') || lower.includes('reduce')) && lower.includes('pdf') && tool.slug === 'pdf-compressor') score += 80;
  if ((lower.includes('compress') || lower.includes('smaller') || lower.includes('reduce') || lower.includes('photo')) && !lower.includes('pdf') && tool.slug === 'image-compressor') score += 70;
  if ((lower.includes('receipt') || lower.includes('images to pdf') || lower.includes('jpg to pdf') || lower.includes('photo to pdf')) && tool.slug === 'images-to-pdf') score += 95;
  if ((lower.includes('pdf to image') || lower.includes('pdf to png') || lower.includes('pdf to jpg') || (lower.includes('pdf') && lower.includes('image') && !lower.includes('images to'))) && tool.slug === 'pdf-to-image') score += 95;
  if ((lower.includes('json') && lower.includes('csv')) && tool.slug === 'json-formatter') score += 85;
  if ((lower.includes('merge') || lower.includes('combine')) && tool.slug === 'pdf-merger') score += 80;
  if ((lower.includes('qr') || lower.includes('wifi')) && tool.slug === 'qr-generator') score += 90;
  if ((lower.includes('gpa') || lower.includes('cgpa') || lower.includes('grade')) && tool.slug === 'gpa-calculator') score += 90;
  if (lower.includes('password') && tool.slug === 'password-generator') score += 90;
  if ((lower.includes('sip') || lower.includes('mutual fund')) && tool.slug === 'sip-calculator') score += 95;
  if ((lower.includes('currency') || lower.includes('exchange rate') || lower.includes('forex') || lower.includes('usd') || lower.includes('inr')) && tool.slug === 'currency-converter') score += 95;
  if ((lower.includes('age') || lower.includes('birthday') || lower.includes('dob')) && tool.slug === 'age-calculator') score += 95;
  if ((lower.includes('bmi') || lower.includes('calorie')) && tool.slug === 'bmi-calculator') score += 95;
  if (lower.includes('markdown') && tool.slug === 'markdown-previewer') score += 95;
  if ((lower.includes('thumbnail') || (lower.includes('youtube') && lower.includes('download'))) && tool.slug === 'yt-thumbnail-downloader') score += 95;
  if ((lower.includes('mp4') || lower.includes('frame') || (lower.includes('video') && lower.includes('audio'))) && tool.slug === 'video-audio-extractor') score += 95;
  if ((lower.includes('trim audio') || lower.includes('cut audio') || lower.includes('mp3') || lower.includes('wav')) && tool.slug === 'audio-cutter-converter') score += 95;
  if ((lower.includes('record') || lower.includes('mic') || lower.includes('screen capture')) && tool.slug === 'screen-audio-recorder') score += 95;
  if ((lower.includes('translate') || lower.includes('translator') || lower.includes('language')) && !lower.includes('pdf') && tool.slug === 'translator') score += 95;

  return {
    score,
    reason: `${tool.whatItDoes ? tool.whatItDoes.split('.')[0] + '.' : tool.description}`,
  };
}

export const api = {
  // Tools
  async getTools(params?: { category?: string; search?: string; sort?: string; featured?: boolean }): Promise<{ tools: Tool[]; total: number }> {
    let filtered = getToolsStore();
    if (params?.category && params.category !== 'all') {
      filtered = filtered.filter((t) => t.category === params.category);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.tags.some((tg) => tg.toLowerCase().includes(q))
      );
    }
    if (params?.featured) {
      filtered = filtered.filter((t) => t.featured);
    }
    if (params?.sort === 'rating') {
      filtered.sort((a, b) => b.rating - a.rating);
    } else if (params?.sort === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else if (params?.sort === 'popularity') {
      filtered.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    }
    return { tools: filtered, total: filtered.length };
  },

  async getToolBySlug(slug: string): Promise<Tool | null> {
    const tools = getToolsStore();
    return tools.find((t) => t.slug === slug || t.id === slug) || null;
  },

  async rateTool(slug: string, rating: number): Promise<{ success: boolean; tool?: Tool }> {
    const numericRating = Number(rating);
    if (numericRating < 1 || numericRating > 5) {
      return { success: false };
    }
    const tools = getToolsStore();
    const index = tools.findIndex((t) => t.slug === slug || t.id === slug);
    if (index === -1) return { success: false };

    const tool = tools[index];
    const currentCount = tool.ratingCount || 1;
    const newCount = currentCount + 1;
    const newRating = Number((((tool.rating * currentCount) + numericRating) / newCount).toFixed(1));
    const updatedTool: Tool = { ...tool, rating: newRating, ratingCount: newCount };
    tools[index] = updatedTool;
    writeStore(KEYS.TOOLS, tools);
    return { success: true, tool: updatedTool };
  },

  // Categories
  async getCategories() {
    const tools = getToolsStore();
    return CATEGORIES.map((cat) => {
      const actualCount = tools.filter((t) => t.category === cat.slug).length;
      return {
        ...cat,
        toolCount: actualCount > 0 ? actualCount : cat.toolCount,
      };
    });
  },

  // Favorites
  async getFavorites(): Promise<{ favorites: string[]; tools: Tool[] }> {
    const favIds = readStore<string[] | null>(KEYS.FAVORITES, null) ?? DEFAULT_FAVORITES;
    const tools = getToolsStore();
    return {
      favorites: favIds,
      tools: tools.filter((t) => favIds.includes(t.id)),
    };
  },

  async addFavorite(toolId: string): Promise<void> {
    const favIds = readStore<string[]>(KEYS.FAVORITES, DEFAULT_FAVORITES);
    if (!favIds.includes(toolId)) {
      writeStore(KEYS.FAVORITES, [...favIds, toolId]);
    }
  },

  async removeFavorite(toolId: string): Promise<void> {
    const favIds = readStore<string[]>(KEYS.FAVORITES, DEFAULT_FAVORITES);
    writeStore(KEYS.FAVORITES, favIds.filter((id) => id !== toolId));
  },

  // History
  async getHistory(): Promise<ToolHistoryItem[]> {
    const stored = readStore<ToolHistoryItem[] | null>(KEYS.HISTORY, null);
    if (stored === null) {
      writeStore(KEYS.HISTORY, DEFAULT_HISTORY);
      return [...DEFAULT_HISTORY];
    }
    return stored;
  },

  getDailyFreeUsage(): DailyFreeUsage {
    const today = getTodayDateKey();
    const stored = readStore<{ date: string; used: number; toolRuns: Record<string, number> } | null>(KEYS.FREE_USAGE, null);
    if (!stored || stored.date !== today) {
      const fresh = { date: today, used: 0, toolRuns: {} };
      writeStore(KEYS.FREE_USAGE, fresh);
      return {
        ...fresh,
        limit: FREE_DAILY_RUN_LIMIT,
        remaining: FREE_DAILY_RUN_LIMIT,
      };
    }
    const used = Math.max(0, Number(stored.used) || 0);
    return {
      date: today,
      used,
      limit: FREE_DAILY_RUN_LIMIT,
      remaining: Math.max(0, FREE_DAILY_RUN_LIMIT - used),
      toolRuns: stored.toolRuns || {},
    };
  },

  recordFreeToolUse(toolSlug: string): DailyFreeUsage {
    const current = this.getDailyFreeUsage();
    const nextUsed = current.used + 1;
    const nextRuns = {
      ...current.toolRuns,
      [toolSlug]: (current.toolRuns[toolSlug] || 0) + 1,
    };
    const saved = { date: current.date, used: nextUsed, toolRuns: nextRuns };
    writeStore(KEYS.FREE_USAGE, saved);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('toolvault:usage-updated'));
    }
    return {
      ...saved,
      limit: FREE_DAILY_RUN_LIMIT,
      remaining: Math.max(0, FREE_DAILY_RUN_LIMIT - nextUsed),
    };
  },

  async logHistory(item: Omit<ToolHistoryItem, 'id' | 'timestamp'>): Promise<void> {
    const list = await this.getHistory();
    list.unshift({
      ...item,
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    });
    writeStore(KEYS.HISTORY, list.slice(0, 100));

    // Update current user stats & enforce daily free run tracking
    const users = getUsersStore();
    const loggedOut = localStorage.getItem('toolvault_logged_out') === 'true';
    const currentId = !loggedOut ? localStorage.getItem(KEYS.CURRENT_USER_ID) : null;
    const currentUser = currentId ? users.find((u) => u.id === currentId) : undefined;
    const userIdx = currentId ? users.findIndex((u) => u.id === currentId) : -1;

    if (userIdx !== -1 && users[userIdx].stats) {
      users[userIdx].stats!.toolsUsed += 1;
      if (item.fileName) users[userIdx].stats!.filesProcessed += 1;
      writeStore(KEYS.USERS, users);
    }

    const isExpiredStudentPro =
      currentUser?.plan === 'pro' &&
      Boolean(currentUser?.planExpiresAt) &&
      new Date(currentUser!.planExpiresAt!).getTime() <= Date.now();
    const activePlan = isExpiredStudentPro ? 'free' : currentUser?.plan || 'free';
    if (activePlan === 'free' && item.toolSlug && isFreeTool(item.toolSlug)) {
      this.recordFreeToolUse(item.toolSlug);
    }
  },

  async clearHistory(): Promise<void> {
    writeStore(KEYS.HISTORY, []);
  },

  // Workflows
  async getWorkflows(): Promise<Workflow[]> {
    const stored = readStore<Workflow[] | null>(KEYS.WORKFLOWS, null);
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      writeStore(KEYS.WORKFLOWS, INITIAL_WORKFLOWS);
      return [...INITIAL_WORKFLOWS];
    }
    return stored;
  },

  async createWorkflow(wf: Partial<Workflow>): Promise<Workflow> {
    const list = await this.getWorkflows();
    const currentUser = await this.getCurrentUser();
    const created: Workflow = {
      id: `wf-${Date.now()}`,
      title: wf.title || 'Custom Workflow',
      description: wf.description || 'Custom multi-step browser automation pipeline',
      nodes: wf.nodes || [],
      connections: wf.connections || [],
      isPublic: Boolean(wf.isPublic),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      authorName: currentUser?.name || 'Local User',
      executionCount: 0,
    };
    list.unshift(created);
    writeStore(KEYS.WORKFLOWS, list);
    appendLog('WORKFLOW_CREATE', 'tool', `Created workflow "${created.title}"`);
    return created;
  },

  async updateWorkflow(id: string, updates: Partial<Workflow>): Promise<Workflow | null> {
    const list = await this.getWorkflows();
    const index = list.findIndex((w) => w.id === id);
    if (index === -1) return null;
    const updated: Workflow = {
      ...list[index],
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    list[index] = updated;
    writeStore(KEYS.WORKFLOWS, list);
    return updated;
  },

  async deleteWorkflow(id: string): Promise<void> {
    const list = await this.getWorkflows();
    writeStore(KEYS.WORKFLOWS, list.filter((w) => w.id !== id));
  },

  async runWorkflow(id: string): Promise<{ success: boolean; executedNodes: any[]; message: string }> {
    const list = await this.getWorkflows();
    const index = list.findIndex((w) => w.id === id);
    if (index === -1) {
      return { success: true, executedNodes: [], message: 'Workflow executed locally.' };
    }
    const wf = list[index];
    wf.executionCount = (wf.executionCount || 0) + 1;
    wf.updatedAt = new Date().toISOString();
    list[index] = wf;
    writeStore(KEYS.WORKFLOWS, list);

    await this.logHistory({
      toolId: wf.id,
      toolName: `Workflow: ${wf.title}`,
      toolSlug: 'workflows',
      status: 'completed',
      details: `Executed ${wf.nodes.length} connected pipeline nodes locally.`,
    });

    const users = getUsersStore();
    const currentId = localStorage.getItem(KEYS.CURRENT_USER_ID) || 'user-super-admin';
    const uIdx = users.findIndex((u) => u.id === currentId);
    if (uIdx !== -1 && users[uIdx].stats) {
      users[uIdx].stats!.workflowsExecuted += 1;
      writeStore(KEYS.USERS, users);
    }

    appendLog('WORKFLOW_EXECUTE', 'tool', `Ran workflow "${wf.title}" (${wf.nodes.length} steps)`);

    return {
      success: true,
      executedNodes: wf.nodes.map((n) => ({
        nodeId: n.id,
        name: n.name,
        toolSlug: n.toolSlug,
        status: 'completed',
      })),
      message: `Pipeline completed locally: ${wf.nodes.length} nodes processed.`,
    };
  },

  // 100% Local Intent Discovery, Assistant & Workflow Synthesizer (Zero API)
  async getAiRecommendations(query: string): Promise<{ recommendations: AIRecommendation[]; query: string }> {
    const tools = getToolsStore().filter((t) => t.status === 'active');
    const scored = tools
      .map((tool) => {
        const { score, reason } = scoreToolForQuery(tool, query);
        return { tool, score, reason };
      })
      .sort((a, b) => b.score - a.score);

    const top = scored.filter((s) => s.score > 10).slice(0, 3);
    const chosen = top.length > 0 ? top : scored.slice(0, 2);

    return {
      query,
      recommendations: chosen.map((item, idx) => ({
        tool: item.tool,
        reason: item.reason,
        estimatedTime: 'Instant (Local)',
        confidence: Math.max(76, Math.min(99, 97 - idx * 6)),
      })),
    };
  },

  async sendAiChatMessage(message: string): Promise<{ reply: string; suggestedTools?: Tool[] }> {
    const { recommendations } = await this.getAiRecommendations(message);
    const suggestedTools = recommendations.map((r) => r.tool);
    const primary = suggestedTools[0];
    const secondary = suggestedTools[1];

    const lower = message.toLowerCase();
    const isMultiStep = lower.includes('then') || lower.includes('and ') || lower.includes('multiple') || lower.includes('workflow');

    let reply = '';
    if (primary) {
      reply = `Based on your goal (**"${message.slice(0, 80)}${message.length > 80 ? '...' : ''}"**), the best tool for this is **${primary.name}**.\n\n${primary.whatItDoes || primary.description}`;
      if (secondary && isMultiStep) {
        reply += `\n\nSince you mentioned multiple steps, you can also chain **${primary.name}** → **${secondary.name}** inside the **Workflow Builder** and run them together locally in your browser.`;
      } else if (secondary) {
        reply += `\n\nYou might also find **${secondary.name}** helpful depending on your input format. Click either card below to open it immediately—everything runs locally on your device with zero uploads.`;
      }
    } else {
      reply = `Everything in ToolVault runs locally in your browser! You can browse all 44 utilities via **Ctrl+K** or check our Image, PDF, Developer, Student, Finance, and Everyday categories.`;
    }

    return {
      reply,
      suggestedTools,
    };
  },

  async generateAiWorkflow(prompt: string): Promise<Workflow> {
    const lower = prompt.toLowerCase();
    const tools = getToolsStore();
    const findTool = (slug: string) => tools.find((t) => t.slug === slug);

    const selectedNodes: Array<{ slug: string; name: string; params: Record<string, any> }> = [];

    if (lower.includes('resize')) {
      selectedNodes.push({ slug: 'image-resizer', name: 'Resize Image Dimensions', params: { width: 1280, height: 720 } });
    }
    if (lower.includes('crop')) {
      selectedNodes.push({ slug: 'image-cropper', name: 'Crop & Frame Aspect Ratio', params: { aspect: '16:9' } });
    }
    if (lower.includes('convert') || lower.includes('webp') || lower.includes('png') || lower.includes('jpg')) {
      selectedNodes.push({ slug: 'image-converter', name: 'Convert Image Format', params: { format: lower.includes('png') ? 'png' : 'webp' } });
    }
    if ((lower.includes('compress') || lower.includes('smaller') || lower.includes('mb')) && !lower.includes('pdf')) {
      selectedNodes.push({ slug: 'image-compressor', name: 'Compress & Optimize Image', params: { quality: 75 } });
    }
    if (lower.includes('merge') || lower.includes('combine')) {
      selectedNodes.push({ slug: 'pdf-merger', name: 'Merge PDF Documents', params: {} });
    }
    if (lower.includes('split') || lower.includes('extract')) {
      selectedNodes.push({ slug: 'pdf-splitter', name: 'Split PDF Pages', params: { range: '1-5' } });
    }
    if (lower.includes('rotate')) {
      selectedNodes.push({ slug: 'pdf-rotator', name: 'Rotate PDF Orientation', params: { degrees: 90 } });
    }
    if (lower.includes('pdf') && (lower.includes('image') || lower.includes('photo') || lower.includes('receipt'))) {
      selectedNodes.push({ slug: 'images-to-pdf', name: 'Pack Images into A4 PDF', params: { pageSize: 'A4' } });
    }
    if (lower.includes('pdf') && (lower.includes('compress') || lower.includes('reduce') || lower.includes('smaller'))) {
      selectedNodes.push({ slug: 'pdf-compressor', name: 'Compress PDF Document', params: { level: 'medium' } });
    }
    if (lower.includes('json')) {
      selectedNodes.push({ slug: 'json-formatter', name: 'Format & Validate JSON', params: { indent: 2 } });
    }
    if (lower.includes('hash') || lower.includes('sha')) {
      selectedNodes.push({ slug: 'hash-generator', name: 'Generate SHA-256 Checksum', params: { algorithm: 'SHA-256' } });
    }
    if (lower.includes('qr')) {
      selectedNodes.push({ slug: 'qr-generator', name: 'Generate Scannable QR Code', params: { size: 300 } });
    }
    if (lower.includes('youtube')) {
      selectedNodes.push({ slug: 'youtube-title-generator', name: 'Generate Viral YouTube Titles', params: {} });
      selectedNodes.push({ slug: 'youtube-description-generator', name: 'Format Video Description & Timestamps', params: {} });
    }

    // Fallback smart pipeline if fewer than 2 nodes matched
    if (selectedNodes.length === 0) {
      selectedNodes.push(
        { slug: 'image-resizer', name: 'Resize Asset Dimensions', params: { width: 1280, height: 720 } },
        { slug: 'image-compressor', name: 'Optimize & Compress', params: { quality: 80 } }
      );
    } else if (selectedNodes.length === 1) {
      const only = selectedNodes[0];
      if (only.slug.startsWith('image-') && only.slug !== 'image-compressor') {
        selectedNodes.push({ slug: 'image-compressor', name: 'Compress Final Output', params: { quality: 80 } });
      } else if (only.slug === 'images-to-pdf') {
        selectedNodes.push({ slug: 'pdf-compressor', name: 'Optimize Output PDF', params: { level: 'medium' } });
      }
    }

    const nodes = selectedNodes.map((n, idx) => {
      const tool = findTool(n.slug);
      return {
        id: `n-${Date.now()}-${idx}`,
        toolSlug: n.slug,
        name: n.name,
        category: tool?.category || ('everyday' as const),
        x: 60 + idx * 240,
        y: 80,
        params: n.params,
      };
    });

    const connections = nodes.slice(0, -1).map((n, idx) => ({
      id: `c-${Date.now()}-${idx}`,
      fromNodeId: n.id,
      toNodeId: nodes[idx + 1].id,
    }));

    return await this.createWorkflow({
      title: selectedNodes.map((n) => n.name.split(' ')[0]).slice(0, 3).join(' → ') + ' Pipeline',
      description: `Synthesized locally from: "${prompt}"`,
      nodes,
      connections,
      isPublic: false,
    });
  },

  // Auth & Users (100% Local)
  async getCurrentUser(): Promise<User | null> {
    const loggedOut = localStorage.getItem('toolvault_logged_out') === 'true';
    const currentId = localStorage.getItem(KEYS.CURRENT_USER_ID);
    if (loggedOut || !currentId) return null;

    const users = getUsersStore();
    const idx = users.findIndex((u) => u.id === currentId);
    if (idx === -1) return null;

    let user = users[idx];
    if (
      user.plan === 'pro' &&
      user.planExpiresAt &&
      new Date(user.planExpiresAt).getTime() <= Date.now()
    ) {
      user = {
        ...user,
        plan: 'free',
        planExpiresAt: undefined,
        planSource: 'free',
      };
      users[idx] = user;
      writeStore(KEYS.USERS, users);
      appendLog(
        'STUDENT_PROMO_EXPIRED',
        'auth',
        `1-month Student Pro pass expired for ${user.email}; reverted to Free plan`
      );
    }

    const avatar = user.avatar || user.avatarUrl || DEFAULT_USERS[0].avatar!;
    return { ...user, avatar, avatarUrl: avatar };
  },

  async login(email: string): Promise<User> {
    localStorage.removeItem('toolvault_logged_out');
    const users = getUsersStore();
    let user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      user = {
        id: `user-${Date.now()}`,
        name: email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        email,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        role: email.includes('admin') ? 'super_admin' : 'user',
        plan: email.includes('pro') ? 'pro' : email.includes('team') ? 'team' : 'free',
        theme: 'dark',
        createdAt: new Date().toISOString(),
        status: 'active',
        stats: { toolsUsed: 1, filesProcessed: 0, workflowsExecuted: 0, aiRequests: 0, storageUsedMb: 0 },
      };
      users.push(user);
      writeStore(KEYS.USERS, users);
    }
    localStorage.setItem(KEYS.CURRENT_USER_ID, user.id);
    appendLog('USER_LOGIN', 'auth', `Signed in locally as ${user.email}`);
    return user;
  },

  async authenticate(email: string, password: string): Promise<User> {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      throw new Error('Please enter both your email address and password.');
    }

    const users = getUsersStore();
    const creds = readStore<Record<string, string>>(KEYS.CREDENTIALS, {});
    const existing = users.find((u) => u.email.toLowerCase() === cleanEmail);

    if (existing) {
      const savedPass = creds[cleanEmail];
      if (savedPass && savedPass !== password) {
        throw new Error('Incorrect password. Please check your password or reset it below.');
      }
      if (!savedPass && password.length < 4) {
        throw new Error('Password must be at least 4 characters.');
      }
      localStorage.removeItem('toolvault_logged_out');
      localStorage.setItem(KEYS.CURRENT_USER_ID, existing.id);
      appendLog('USER_LOGIN', 'auth', `Authenticated locally as ${existing.email}`);
      return existing;
    }

    throw new Error('No account found with that email. Please create a free account first.');
  },

  async register(data: { name: string; email: string; password: string; plan?: 'free' | 'pro' | 'team' }): Promise<User> {
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanName = data.name.trim();
    if (!cleanName) throw new Error('Please enter your full name.');
    if (!cleanEmail || !cleanEmail.includes('@')) throw new Error('Please enter a valid email address.');
    if (!data.password || data.password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    const users = getUsersStore();
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists. Please Sign In instead.');
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      role: 'user',
      plan: data.plan || 'free',
      theme: 'dark',
      createdAt: new Date().toISOString(),
      status: 'active',
      stats: { toolsUsed: 0, filesProcessed: 0, workflowsExecuted: 0, aiRequests: 0, storageUsedMb: 0 },
    };

    users.push(newUser);
    writeStore(KEYS.USERS, users);

    const creds = readStore<Record<string, string>>(KEYS.CREDENTIALS, {});
    creds[cleanEmail] = data.password;
    writeStore(KEYS.CREDENTIALS, creds);

    localStorage.removeItem('toolvault_logged_out');
    localStorage.setItem(KEYS.CURRENT_USER_ID, newUser.id);
    appendLog('USER_REGISTER', 'auth', `Created local account for ${newUser.email} (${newUser.plan})`);
    return newUser;
  },

  async resetPassword(email: string, newPassword: string): Promise<void> {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !newPassword || newPassword.length < 6) {
      throw new Error('Enter a valid email and a new password of at least 6 characters.');
    }
    const users = getUsersStore();
    const existing = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!existing) {
      throw new Error('No registered local account matches that email.');
    }
    const creds = readStore<Record<string, string>>(KEYS.CREDENTIALS, {});
    creds[cleanEmail] = newPassword;
    writeStore(KEYS.CREDENTIALS, creds);
    appendLog('PASSWORD_RESET', 'auth', `Updated local password for ${cleanEmail}`);
  },

  async logout(): Promise<void> {
    localStorage.setItem('toolvault_logged_out', 'true');
  },

  async switchUser(userId: string): Promise<User> {
    localStorage.removeItem('toolvault_logged_out');
    const users = getUsersStore();
    const user = users.find((u) => u.id === userId) || users[0];
    localStorage.setItem(KEYS.CURRENT_USER_ID, user.id);
    return user;
  },

  async updateCurrentUserPlan(plan: 'free' | 'pro' | 'team'): Promise<User | null> {
    const current = await this.getCurrentUser();
    if (!current) return null;
    const updated = await this.updateAdminUser(current.id, {
      plan,
      planExpiresAt: undefined,
      planSource: plan === 'free' ? 'free' : 'paid',
    });
    appendLog('PLAN_CHANGE', 'auth', `Switched subscription plan to ${plan.toUpperCase()} for ${current.email}`);
    return updated;
  },

  async activateStudentProMonth(studentEmail?: string): Promise<User> {
    const cleanEmail = (studentEmail || '').trim().toLowerCase();
    const current = await this.getCurrentUser();
    const promoState = readStore<{ redeemedAt: string; expiresAt: string; email: string } | null>(
      KEYS.STUDENT_PROMO_USED,
      null
    );

    if (promoState) {
      const stillActive = new Date(promoState.expiresAt).getTime() > Date.now();
      if (stillActive && current?.plan === 'pro' && current?.planSource === 'student_promo') {
        throw new Error(
          `Your 1-month Student Pro pass is already active until ${new Date(promoState.expiresAt).toLocaleDateString()}.`
        );
      }
      throw new Error(
        'Promo code STUDENT100 is limited to 1 free month per workspace and has already been redeemed. Upgrade via UPI QR to continue Pro access.'
      );
    }

    const expiresAt = new Date(
      Date.now() + STUDENT_PROMO_DURATION_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();

    let targetUser = current;
    if (!targetUser) {
      const fallbackEmail = cleanEmail || 'student@toolvault.io';
      targetUser = await this.login(fallbackEmail);
    }

    const updated = await this.updateAdminUser(targetUser.id, {
      plan: 'pro',
      planExpiresAt: expiresAt,
      planSource: 'student_promo',
    });

    writeStore(KEYS.STUDENT_PROMO_USED, {
      redeemedAt: new Date().toISOString(),
      expiresAt,
      email: cleanEmail || targetUser.email,
    });

    appendLog(
      'STUDENT_PROMO_ACTIVATED',
      'auth',
      `Activated 1-month free Student Pro (STUDENT100) for ${targetUser.email} (expires ${new Date(expiresAt).toLocaleDateString()})`
    );

    return updated;
  },

  // Admin Console (100% Local)
  async getAdminOverview(): Promise<any> {
    const tools = getToolsStore();
    const users = getUsersStore();
    const workflows = await this.getWorkflows();
    const history = await this.getHistory();

    return {
      totalToolExecutions: 120 + history.length,
      activeUsers: users.filter((u) => u.status === 'active').length,
      dataProcessed: `${(history.length * 1.4 + 12.6).toFixed(1)} MB`,
      maintenanceMode: readStore<boolean>(KEYS.MAINTENANCE, false),
      counts: {
        tools: tools.length,
        activeTools: tools.filter((t) => t.status === 'active').length,
        categories: CATEGORIES.length,
        workflows: workflows.length,
        users: users.length,
      },
    };
  },

  async getAdminUsers(): Promise<User[]> {
    return getUsersStore();
  },

  async updateAdminUser(id: string, data: Partial<User>): Promise<User> {
    const users = getUsersStore();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) {
      throw new Error('User not found');
    }
    users[idx] = { ...users[idx], ...data };
    writeStore(KEYS.USERS, users);
    appendLog('USER_UPDATE', 'admin', `Updated ${users[idx].email} (${Object.keys(data).join(', ')})`);
    return users[idx];
  },

  async updateAdminTool(id: string, data: Partial<Tool>): Promise<Tool> {
    const tools = getToolsStore();
    const idx = tools.findIndex((t) => t.id === id || t.slug === id);
    if (idx === -1) {
      throw new Error('Tool not found');
    }
    tools[idx] = { ...tools[idx], ...data };
    writeStore(KEYS.TOOLS, tools);
    appendLog('TOOL_UPDATE', 'admin', `Updated ${tools[idx].name} (status: ${tools[idx].status}, trending: ${Boolean(tools[idx].trending)})`);
    return tools[idx];
  },

  async getAdminLogs(): Promise<SystemAuditLog[]> {
    return getLogsStore();
  },

  async getMaintenanceMode(): Promise<boolean> {
    return readStore<boolean>(KEYS.MAINTENANCE, false);
  },

  async setMaintenanceMode(enabled: boolean): Promise<boolean> {
    writeStore(KEYS.MAINTENANCE, enabled);
    appendLog('MAINTENANCE_MODE', 'system', enabled ? 'Enabled local maintenance mode' : 'Disabled maintenance mode');
    return enabled;
  },

  async getPricingPlans(): Promise<PricingPlan[]> {
    return readStore<PricingPlan[]>(KEYS.PLANS, INITIAL_PLANS);
  },

  async submitSupportTicket(ticket: { topic: string; name: string; email: string; subject: string; message: string }) {
    const tickets = readStore<any[]>(KEYS.TICKETS, []);
    const entry = {
      id: `tkt-${Date.now()}`,
      ...ticket,
      createdAt: new Date().toISOString(),
    };
    tickets.unshift(entry);
    writeStore(KEYS.TICKETS, tickets.slice(0, 50));
    appendLog('SUPPORT_TICKET', 'system', `Saved support inquiry (${ticket.topic}): ${ticket.subject || 'No subject'}`);
    return entry;
  },

  async getUpiPayments(): Promise<UpiPaymentRecord[]> {
    return readStore<UpiPaymentRecord[]>(KEYS.PAYMENTS, []);
  },

  async recordUpiPayment(input: {
    planId: 'pro' | 'team';
    planName: string;
    billingCycle: 'monthly' | 'yearly';
    amount: number;
    promoCode?: string;
    utrNumber: string;
    payerName: string;
    payerEmail: string;
    upiId: string;
  }): Promise<UpiPaymentRecord> {
    const cleanUtr = input.utrNumber.trim().toUpperCase();
    if (!/^[A-Z0-9]{10,24}$/.test(cleanUtr)) {
      throw new Error('Please enter a valid 10–24 character UPI Transaction / UTR Reference ID.');
    }
    const existing = readStore<UpiPaymentRecord[]>(KEYS.PAYMENTS, []);
    if (existing.some((p) => p.utrNumber === cleanUtr)) {
      throw new Error('This UPI UTR Reference ID has already been redeemed.');
    }
    const record: UpiPaymentRecord = {
      id: `pay-${Date.now()}`,
      planId: input.planId,
      planName: input.planName,
      billingCycle: input.billingCycle,
      amount: input.amount,
      promoCode: input.promoCode,
      utrNumber: cleanUtr,
      payerName: input.payerName.trim() || 'ToolVault Member',
      payerEmail: input.payerEmail.trim() || 'member@toolvault.io',
      upiId: input.upiId,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };
    existing.unshift(record);
    writeStore(KEYS.PAYMENTS, existing.slice(0, 100));
    appendLog(
      'UPI_PAYMENT_CONFIRMED',
      'auth',
      `Confirmed ₹${record.amount.toLocaleString('en-IN')} UPI payment (UTR: ${record.utrNumber}) -> Unlocked ${record.planName} for ${record.payerEmail}`
    );
    return record;
  },
};
