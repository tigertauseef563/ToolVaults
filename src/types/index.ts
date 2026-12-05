export type ToolCategory =
  | 'student'
  | 'creator'
  | 'image'
  | 'pdf'
  | 'developer'
  | 'productivity'
  | 'finance'
  | 'everyday';

export interface Tool {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: ToolCategory;
  iconName: string;
  version: string;
  status: 'active' | 'beta' | 'maintenance' | 'disabled';
  inputTypes?: string[];
  outputTypes?: string[];
  limits?: string;
  requiresAuthentication?: boolean;
  processingType?: 'client' | 'server' | 'hybrid';
  popularity?: number; // 0 - 100
  rating: number; // 1 - 5
  ratingCount?: number;
  featured?: boolean;
  trending?: boolean;
  isNew?: boolean;
  tags: string[];
  whatItDoes?: string;
  howToUse?: string[];
  instructions?: string[];
  features?: string[];
  supportedFormats?: string[];
  faq?: { question: string; answer: string }[];
  relatedToolSlugs?: string[];
  views?: number;
}

export interface CategoryInfo {
  id: ToolCategory;
  name: string;
  slug: string;
  description: string;
  iconName: string;
  color: string;
  toolCount: number;
}

export type UserRole = 'super_admin' | 'admin' | 'editor' | 'support' | 'analyst' | 'user';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  avatarUrl?: string;
  role: string;
  plan: 'free' | 'pro' | 'team';
  planExpiresAt?: string;
  planSource?: 'free' | 'paid' | 'student_promo';
  theme?: 'dark' | 'light' | 'system';
  createdAt?: string;
  status?: 'active' | 'suspended';
  stats?: {
    toolsUsed: number;
    filesProcessed: number;
    workflowsExecuted: number;
    aiRequests: number;
    storageUsedMb: number;
  };
}

export interface ToolHistoryItem {
  id: string;
  toolId: string;
  toolName: string;
  toolSlug: string;
  timestamp: string;
  status: 'completed' | 'failed' | 'processing';
  details: string;
  fileName?: string;
  fileSize?: string;
}

export type HistoryItem = ToolHistoryItem;

export interface WorkflowNode {
  id: string;
  toolSlug: string;
  name: string;
  category: ToolCategory;
  x: number;
  y: number;
  params: Record<string, any>;
  status?: 'idle' | 'running' | 'success' | 'failed';
}

export interface WorkflowConnection {
  id: string;
  fromNodeId: string;
  toNodeId: string;
}

export interface Workflow {
  id: string;
  title: string;
  description: string;
  nodes: WorkflowNode[];
  connections: WorkflowConnection[];
  isPublic?: boolean;
  createdAt: string;
  updatedAt: string;
  authorName?: string;
  executionCount?: number;
}

export interface AIRecommendation {
  tool: Tool;
  reason: string;
  estimatedTime: string;
  confidence: number;
}

export interface AIMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestedTools?: Tool[];
  suggestedWorkflow?: Workflow;
}

export interface PricingPlan {
  id: 'free' | 'pro' | 'team' | string;
  name: string;
  tagline: string;
  priceMonthly: number;
  priceYearly: number;
  featured?: boolean;
  badge?: string;
  savingsNote?: string;
  trialDays?: number;
  ctaLabel?: string;
  features: string[];
  limits: {
    dailyExecutions: number;
    maxFileSizeMb: number;
    aiRequestsPerDay: number;
    maxWorkflows: number;
    batchProcessing: boolean;
    prioritySupport: boolean;
  };
}

export interface SystemAuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  category: 'auth' | 'admin' | 'tool' | 'system' | 'security';
  details: string;
  ipAddress: string;
}

export interface UpiPaymentRecord {
  id: string;
  planId: 'pro' | 'team';
  planName: string;
  billingCycle: 'monthly' | 'yearly';
  amount: number;
  promoCode?: string;
  utrNumber: string;
  payerName: string;
  payerEmail: string;
  upiId: string;
  status: 'confirmed' | 'flagged';
  createdAt: string;
}

