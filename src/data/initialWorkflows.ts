import { Workflow } from '../types';

export const INITIAL_WORKFLOWS: Workflow[] = [
  {
    id: 'wf-yt-image',
    title: 'YouTube Thumbnail & Asset Optimizer',
    description: 'Automate the end-to-end processing of YouTube thumbnails: scales to 1280x720, converts to high-efficiency WebP, and losslessly compresses below 2MB.',
    authorName: 'ToolVault Team',
    executionCount: 2480,
    isPublic: true,
    createdAt: '2026-08-15T10:00:00.000Z',
    updatedAt: '2026-08-20T14:30:00.000Z',
    nodes: [
      {
        id: 'n1',
        toolSlug: 'image-resizer',
        name: 'Resize to 1280x720',
        category: 'image',
        x: 60,
        y: 80,
        params: { width: 1280, height: 720, maintainAspect: true }
      },
      {
        id: 'n2',
        toolSlug: 'image-converter',
        name: 'Convert to WebP',
        category: 'image',
        x: 320,
        y: 80,
        params: { targetFormat: 'webp' }
      },
      {
        id: 'n3',
        toolSlug: 'image-compressor',
        name: 'Compress Quality (75%)',
        category: 'image',
        x: 580,
        y: 80,
        params: { quality: 75, maxKb: 2000 }
      },
      {
        id: 'n4',
        toolSlug: 'color-palette-generator',
        name: 'Extract Dominant Colors',
        category: 'creator',
        x: 840,
        y: 80,
        params: { count: 5 }
      }
    ],
    connections: [
      { id: 'c1', fromNodeId: 'n1', toNodeId: 'n2' },
      { id: 'c2', fromNodeId: 'n2', toNodeId: 'n3' },
      { id: 'c3', fromNodeId: 'n3', toNodeId: 'n4' }
    ]
  },
  {
    id: 'wf-pdf-pack',
    title: 'Multi-Document PDF Pipeline',
    description: 'Converts scanned image files, packages them into standard A4 PDF pages, and optimizes byte footprint for portal submissions.',
    authorName: 'ToolVault Team',
    executionCount: 1890,
    isPublic: true,
    createdAt: '2026-08-18T12:00:00.000Z',
    updatedAt: '2026-08-22T09:15:00.000Z',
    nodes: [
      {
        id: 'p1',
        toolSlug: 'images-to-pdf',
        name: 'Images → PDF',
        category: 'pdf',
        x: 80,
        y: 80,
        params: { pageSize: 'A4', orientation: 'portrait' }
      },
      {
        id: 'p2',
        toolSlug: 'pdf-compressor',
        name: 'Compress PDF Stream',
        category: 'pdf',
        x: 380,
        y: 80,
        params: { level: 'recommended' }
      },
      {
        id: 'p3',
        toolSlug: 'password-generator',
        name: 'Generate Document Encryption Pass',
        category: 'everyday',
        x: 680,
        y: 80,
        params: { length: 16 }
      }
    ],
    connections: [
      { id: 'cp1', fromNodeId: 'p1', toNodeId: 'p2' },
      { id: 'cp2', fromNodeId: 'p2', toNodeId: 'p3' }
    ]
  },
  {
    id: 'wf-dev-security',
    title: 'Developer Config & Payload Sanitizer',
    description: 'Format raw JSON payloads, inspect security tokens with JWT decode, and generate cryptographically signed verification hashes.',
    authorName: 'Alex Chen (Staff Dev)',
    executionCount: 1320,
    isPublic: true,
    createdAt: '2026-08-25T16:00:00.000Z',
    updatedAt: '2026-08-28T11:00:00.000Z',
    nodes: [
      {
        id: 'd1',
        toolSlug: 'json-formatter',
        name: 'Format & Validate JSON',
        category: 'developer',
        x: 80,
        y: 80,
        params: { indent: 2 }
      },
      {
        id: 'd2',
        toolSlug: 'jwt-decoder',
        name: 'Inspect JWT Claims',
        category: 'developer',
        x: 380,
        y: 80,
        params: {}
      },
      {
        id: 'd3',
        toolSlug: 'hash-generator',
        name: 'Compute SHA-256 Digest',
        category: 'developer',
        x: 680,
        y: 80,
        params: { algorithm: 'SHA-256' }
      }
    ],
    connections: [
      { id: 'cd1', fromNodeId: 'd1', toNodeId: 'd2' },
      { id: 'cd2', fromNodeId: 'd2', toNodeId: 'd3' }
    ]
  }
];
