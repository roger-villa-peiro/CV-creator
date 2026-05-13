/**
 * Gemini AI Service for ATS Auditor
 * Uses gemini-2.5-pro-preview for CV analysis and optimization
 */

import type { GeoTarget, AuditMode } from './atsAuditor'

// API Configuration
const GEMINI_PRIMARY_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent'
const GEMINI_BACKUP_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'
const GEMINI_FLASH_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent'

// --- API Key Management (localStorage) ---
const API_KEY_STORAGE_KEY = 'ats_auditor_api_key'

export function getApiKey(): string {
    const key = localStorage.getItem(API_KEY_STORAGE_KEY)
    if (!key) {
        throw new Error('API_KEY_MISSING')
    }
    return key
}

export function setApiKey(key: string): void {
    localStorage.setItem(API_KEY_STORAGE_KEY, key.trim())
}

export function hasApiKey(): boolean {
    return !!localStorage.getItem(API_KEY_STORAGE_KEY)
}

export function clearApiKey(): void {
    localStorage.removeItem(API_KEY_STORAGE_KEY)
}

// ============================================================================
// CV VISUAL THEMES - Based on NotebookLM "Engineering CV Visuals Research"
// ============================================================================

interface CVTheme {
    name: string
    displayName: string
    colors: {
        primary: string
        secondary: string
        accent: string
        background: string
        text: string
    }
    fonts: {
        heading: string
        body: string
    }
    imagePrompt: string
    cssStyles: string
}

export const CV_THEMES: CVTheme[] = [
    {
        name: 'euro-tech-standard',
        displayName: 'Euro-Tech Standard',
        colors: {
            primary: '#003366',
            secondary: '#4A5568',
            accent: '#0056b3',
            background: '#FFFFFF',
            text: '#1A202C'
        },
        fonts: {
            heading: 'Roboto, Arial, sans-serif',
            body: 'Roboto, Arial, sans-serif'
        },
        imagePrompt: 'Corporate European engineering style. Navy blue accents, clean borders, maximum readability.',
        cssStyles: `
            body { font-family: 'Roboto', 'Arial', sans-serif; background: #FFFFFF; color: #1A202C; max-width: 800px; margin: 0 auto; padding: 40px 48px; line-height: 1.55; font-size: 10.5pt; }
            h1 { color: #003366; font-size: 26pt; font-weight: 700; margin: 0 0 4px 0; text-transform: uppercase; letter-spacing: 0.5px; }
            .subtitle { color: #4A5568; font-size: 12pt; margin: 0 0 6px 0; font-weight: 400; }
            .contact { color: #4A5568; font-size: 9.5pt; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 2px solid #003366; }
            .contact a { color: #0056b3; text-decoration: none; }
            h2 { color: #003366; font-size: 12pt; font-weight: 700; border-bottom: 2px solid #003366; padding-bottom: 4px; margin: 28px 0 14px 0; text-transform: uppercase; letter-spacing: 1px; }
            .entry { margin-bottom: 16px; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
            .job-title { font-weight: 700; color: #1A202C; font-size: 11pt; }
            .company { font-weight: 600; color: #4A5568; font-size: 10.5pt; }
            .date { color: #4A5568; font-size: 9.5pt; font-weight: 500; white-space: nowrap; }
            ul { padding-left: 18px; margin: 4px 0 0 0; }
            li { margin-bottom: 3px; font-size: 10pt; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
            .skill-category { margin-bottom: 8px; }
            .skill-category strong { color: #003366; font-size: 10pt; }
            @media print { body { padding: 20px 24px; } h2 { break-after: avoid; } .entry { break-inside: avoid; } }
        `
    },
    {
        name: 'nordic-lagom',
        displayName: 'Nordic Lagom',
        colors: {
            primary: '#2C3E50',
            secondary: '#7F8C8D',
            accent: '#BDC3C7',
            background: '#FAFAFA',
            text: '#2C3E50'
        },
        fonts: {
            heading: 'Inter, Helvetica, sans-serif',
            body: 'Inter, Helvetica, sans-serif'
        },
        imagePrompt: 'Minimalist Scandinavian design. Generous whitespace, subtle typography, content-first.',
        cssStyles: `
            body { font-family: 'Inter', 'Helvetica', sans-serif; background: #FAFAFA; color: #2C3E50; max-width: 740px; margin: 0 auto; padding: 56px 52px; line-height: 1.65; font-size: 10pt; }
            h1 { color: #2C3E50; font-size: 30pt; font-weight: 300; margin: 0 0 4px 0; letter-spacing: -1px; }
            .subtitle { color: #7F8C8D; font-size: 12pt; font-weight: 400; margin: 0 0 8px 0; }
            .contact { color: #95A5A6; font-size: 9pt; margin-bottom: 44px; letter-spacing: 0.3px; }
            .contact a { color: #7F8C8D; text-decoration: none; border-bottom: 1px solid #BDC3C7; }
            h2 { color: #2C3E50; font-size: 9pt; font-weight: 600; text-transform: uppercase; letter-spacing: 3px; margin: 40px 0 18px 0; padding-bottom: 8px; border-bottom: 1px solid #ECF0F1; }
            .entry { margin-bottom: 20px; }
            .entry-header { margin-bottom: 4px; }
            .job-title { font-weight: 600; font-size: 11pt; color: #2C3E50; }
            .company { color: #7F8C8D; font-weight: 400; font-size: 10pt; }
            .date { color: #95A5A6; font-size: 9pt; display: block; margin-top: 2px; }
            ul { padding-left: 14px; list-style-type: '–  '; margin: 6px 0 0 0; }
            li { margin-bottom: 6px; color: #34495E; font-size: 10pt; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
            .skill-tag { font-size: 8.5pt; color: #7F8C8D; padding: 3px 10px; border: 1px solid #D5DBDB; border-radius: 20px; }
            @media print { body { padding: 24px 28px; background: #fff; } }
        `
    },
    {
        name: 'silicon-precision',
        displayName: 'Silicon Precision',
        colors: {
            primary: '#000000',
            secondary: '#555555',
            accent: '#00D4AA',
            background: '#FFFFFF',
            text: '#000000'
        },
        fonts: {
            heading: 'JetBrains Mono, monospace',
            body: 'Inter, sans-serif'
        },
        imagePrompt: 'Code-editor inspired technical resume. Monospace headers, high contrast, numbered sections.',
        cssStyles: `
            body { font-family: 'Inter', sans-serif; background: #FFFFFF; color: #111; max-width: 800px; margin: 0 auto; padding: 40px 44px; line-height: 1.5; font-size: 10pt; }
            h1 { font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 24pt; font-weight: 700; margin: 0 0 4px 0; letter-spacing: -1px; color: #000; }
            .subtitle { font-family: 'JetBrains Mono', monospace; color: #555; font-size: 10pt; margin: 0 0 6px 0; }
            .contact { font-family: 'JetBrains Mono', monospace; font-size: 8.5pt; color: #666; margin-bottom: 28px; padding-bottom: 12px; border-bottom: 1px solid #ddd; }
            .contact a { color: #00D4AA; text-decoration: none; }
            h2 { font-family: 'JetBrains Mono', monospace; font-size: 11pt; font-weight: 700; color: #000; border-bottom: 1px solid #000; padding-bottom: 6px; margin: 30px 0 14px 0; text-transform: uppercase; }
            .entry { margin-bottom: 16px; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; }
            .job-title { font-weight: 700; font-size: 10.5pt; }
            .company { font-weight: 500; color: #333; font-size: 10pt; }
            .date { font-family: 'JetBrains Mono', monospace; font-size: 8.5pt; color: #888; }
            ul { padding-left: 18px; margin: 4px 0 0 0; }
            li { margin-bottom: 3px; font-size: 9.5pt; }
            .skill-tag { display: inline-block; border: 1px solid #222; padding: 2px 8px; margin: 2px; font-family: 'JetBrains Mono', monospace; font-size: 7.5pt; border-radius: 3px; background: #f8f8f8; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
            @media print { body { padding: 20px 24px; } }
        `
    },
    {
        name: 'industrial-executive',
        displayName: 'Industrial Executive',
        colors: {
            primary: '#1B2A3D',
            secondary: '#5A6B7D',
            accent: '#0097A7',
            background: '#FFFFFF',
            text: '#1B2A3D'
        },
        fonts: {
            heading: 'Source Sans Pro, sans-serif',
            body: 'Source Sans Pro, sans-serif'
        },
        imagePrompt: 'Industrial engineering executive style. Charcoal + teal accents, metrics highlighted, structured and authoritative.',
        cssStyles: `
            body { font-family: 'Source Sans 3', 'Source Sans Pro', sans-serif; background: #FFFFFF; color: #1B2A3D; max-width: 800px; margin: 0 auto; padding: 40px 48px; line-height: 1.55; font-size: 10.5pt; }
            h1 { color: #1B2A3D; font-size: 28pt; font-weight: 700; margin: 0 0 2px 0; letter-spacing: -0.5px; }
            .subtitle { color: #0097A7; font-size: 13pt; font-weight: 600; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px; }
            .contact { color: #5A6B7D; font-size: 9.5pt; margin-bottom: 20px; padding-bottom: 14px; border-bottom: 3px solid #1B2A3D; }
            .contact a { color: #0097A7; text-decoration: none; }
            h2 { color: #FFFFFF; background: #1B2A3D; font-size: 10.5pt; font-weight: 700; padding: 6px 14px; margin: 26px 0 14px 0; text-transform: uppercase; letter-spacing: 1.5px; }
            .entry { margin-bottom: 16px; padding-left: 4px; border-left: 3px solid #0097A7; padding-left: 14px; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; }
            .job-title { font-weight: 700; font-size: 11.5pt; color: #1B2A3D; }
            .company { font-weight: 600; color: #5A6B7D; font-size: 10.5pt; }
            .date { color: #5A6B7D; font-size: 9.5pt; font-weight: 600; }
            ul { padding-left: 18px; margin: 6px 0 0 0; }
            li { margin-bottom: 4px; font-size: 10pt; }
            li strong, li b { color: #0097A7; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
            .skill-tag { display: inline-block; background: #E0F7FA; color: #00838F; padding: 3px 10px; font-size: 8.5pt; font-weight: 600; border-radius: 3px; }
            .metric { color: #0097A7; font-weight: 700; }
            @media print { body { padding: 20px 24px; } h2 { background: #1B2A3D !important; color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } .entry { break-inside: avoid; } }
        `
    },
    {
        name: 'mediterranean-professional',
        displayName: 'Mediterranean Professional',
        colors: {
            primary: '#2D2926',
            secondary: '#6B5B4E',
            accent: '#C17817',
            background: '#FFFEF9',
            text: '#2D2926'
        },
        fonts: {
            heading: 'Lora, Georgia, serif',
            body: 'Open Sans, Helvetica, sans-serif'
        },
        imagePrompt: 'Warm Mediterranean professional style. Serif headings, warm tones, elegant chronological layout.',
        cssStyles: `
            body { font-family: 'Open Sans', 'Helvetica', sans-serif; background: #FFFEF9; color: #2D2926; max-width: 780px; margin: 0 auto; padding: 44px 50px; line-height: 1.6; font-size: 10.5pt; }
            h1 { font-family: 'Lora', 'Georgia', serif; color: #2D2926; font-size: 28pt; font-weight: 700; margin: 0 0 4px 0; }
            .subtitle { font-family: 'Lora', serif; color: #C17817; font-size: 12pt; font-weight: 400; font-style: italic; margin: 0 0 8px 0; }
            .contact { color: #6B5B4E; font-size: 9.5pt; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #D4C5B2; }
            .contact a { color: #C17817; text-decoration: none; }
            h2 { font-family: 'Lora', 'Georgia', serif; color: #2D2926; font-size: 13pt; font-weight: 700; margin: 30px 0 14px 0; padding-bottom: 6px; border-bottom: 2px solid #C17817; }
            .entry { margin-bottom: 18px; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
            .job-title { font-weight: 700; font-size: 11pt; color: #2D2926; }
            .company { font-weight: 600; color: #6B5B4E; font-size: 10.5pt; font-style: italic; }
            .date { color: #8D7B6B; font-size: 9.5pt; font-weight: 500; }
            ul { padding-left: 18px; margin: 4px 0 0 0; }
            li { margin-bottom: 4px; font-size: 10pt; color: #3D3530; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
            .skill-tag { display: inline-block; color: #6B5B4E; padding: 3px 10px; font-size: 8.5pt; border: 1px solid #D4C5B2; border-radius: 4px; background: #FFF9F0; }
            @media print { body { padding: 20px 24px; background: #fff; } }
        `
    }
    ,
    // ========================================================================
    // NEW THEMES — Extracted from NotebookLM "CV Temas Visuales" (82 sources)
    // ========================================================================
    {
        name: 'tectonic-graphite-cobalt-precision',
        displayName: 'Tectonic Graphite & Cobalt Precision',
        colors: {
            primary: '#2F3640',
            secondary: '#57606F',
            accent: '#487EB0',
            background: '#F5F6FA',
            text: '#1E272E'
        },
        fonts: {
            heading: 'Outfit, sans-serif',
            body: 'Figtree, sans-serif'
        },
        imagePrompt: 'A modern Tectonic Graphite & Cobalt Precision theme. Grid accent, solid typography, well structured.',
        cssStyles: `
            :root { --primary: #2F3640; --accent: #487EB0; --neutral: #F5F6FA; --text-dark: #1E272E; --text-light: #57606F; --border: #DCDDE1; --white: #FFFFFF; }
            body { background: var(--white); font-family: 'Figtree', sans-serif; color: var(--text-dark); line-height: 1.6; padding: 50px 60px; font-size: 10pt; max-width: 800px; margin: 0 auto; position: relative; }
            body::before { content: ""; position: absolute; top: 0; right: 0; width: 150px; height: 150px; background: linear-gradient(45deg, transparent 48%, var(--border) 49%, var(--border) 51%, transparent 52%); background-size: 10px 10px; opacity: 0.3; z-index: -1; }
            header { margin-bottom: 48px; border-left: 4px solid var(--accent); padding-left: 24px; }
            h1 { font-family: 'Outfit', sans-serif; font-size: 26pt; font-weight: 700; text-transform: uppercase; letter-spacing: -0.5px; color: var(--primary); line-height: 1; margin-bottom: 8px; }
            .subtitle { font-family: 'Outfit', sans-serif; font-size: 12pt; color: var(--accent); font-weight: 600; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 16px; }
            .contact { display: flex; flex-wrap: wrap; gap: 15px; font-size: 9pt; color: var(--text-light); font-weight: 500; margin-bottom: 30px;}
            .contact a { color: var(--text-light); text-decoration: none; }
            section { margin-bottom: 40px; }
            h2 { font-family: 'Outfit', sans-serif; font-size: 11pt; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: var(--primary); margin-bottom: 20px; display: flex; align-items: center; gap: 12px; }
            h2::after { content: ""; height: 1px; flex-grow: 1; background: var(--border); }
            p { font-size: 10pt; color: var(--text-light); text-align: justify; }
            .entry { margin-bottom: 24px; position: relative; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; flex-wrap: wrap;}
            .job-title { font-size: 11pt; font-weight: 700; color: var(--primary); }
            .date { font-size: 9pt; font-weight: 600; color: var(--accent); background: var(--neutral); padding: 2px 8px; border-radius: 4px; }
            .company { font-size: 10pt; font-weight: 500; color: var(--text-light); margin-bottom: 8px; display: block; }
            ul { list-style: none; padding-left: 0; margin-top: 4px; }
            ul li { font-size: 9.5pt; color: var(--text-light); margin-bottom: 6px; padding-left: 15px; position: relative; }
            ul li::before { content: "—"; position: absolute; left: 0; color: var(--accent); font-weight: bold; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
            .skill-category { margin-bottom: 8px; width: 100%; }
            .skill-category strong { font-size: 10pt; font-weight: 700; color: var(--text-dark); margin-bottom: 6px; text-transform: uppercase; display: block; }
            .skill-tag { font-size: 8.5pt; background: var(--white); color: var(--primary); border: 1px solid var(--border); padding: 4px 10px; border-radius: 2px; font-weight: 500; transition: all 0.2s; display: inline-block; margin: 0 4px 4px 0;}
            @media print { body { padding: 20px 24px; }  body::before { display: none; } }
        `
    },
    {
        name: 'machine-oil-matrix',
        displayName: 'Machine Oil Matrix',
        colors: {
            primary: '#0F141A',
            secondary: '#3C5366',
            accent: '#7A8C98',
            background: '#D8DDE1',
            text: '#0F141A'
        },
        fonts: {
            heading: 'IBM Plex Mono, monospace',
            body: 'Inter, sans-serif'
        },
        imagePrompt: 'Dark technical interface, terminal-inspired engineering CV. Deep navy tones with muted teal accents.',
        cssStyles: `
            body { font-family: 'Inter', sans-serif; background: #D8DDE1; color: #0F141A; max-width: 800px; margin: 0 auto; padding: 40px 48px; line-height: 1.5; font-size: 10pt; }
            h1 { font-family: 'IBM Plex Mono', monospace; color: #0F141A; font-size: 24pt; font-weight: 700; margin: 0 0 4px 0; letter-spacing: -1px; }
            .subtitle { font-family: 'IBM Plex Mono', monospace; color: #3C5366; font-size: 10pt; margin: 0 0 6px 0; font-weight: 500; text-transform: uppercase; letter-spacing: 2px; }
            .contact { font-family: 'IBM Plex Mono', monospace; font-size: 8.5pt; color: #3C5366; margin-bottom: 28px; padding-bottom: 12px; border-bottom: 2px solid #0F141A; }
            .contact a { color: #7A8C98; text-decoration: none; }
            h2 { font-family: 'IBM Plex Mono', monospace; font-size: 10pt; font-weight: 700; color: #0F141A; border-bottom: 2px solid #3C5366; padding-bottom: 6px; margin: 30px 0 14px 0; text-transform: uppercase; letter-spacing: 2px; }
            .entry { margin-bottom: 16px; padding-left: 12px; border-left: 3px solid #7A8C98; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; }
            .job-title { font-weight: 700; font-size: 10.5pt; }
            .company { font-weight: 500; color: #3C5366; font-size: 10pt; }
            .date { font-family: 'IBM Plex Mono', monospace; font-size: 8.5pt; color: #7A8C98; }
            ul { padding-left: 18px; margin: 4px 0 0 0; }
            li { margin-bottom: 3px; font-size: 9.5pt; }
            .skill-tag { display: inline-block; border: 1px solid #3C5366; padding: 2px 8px; margin: 2px; font-family: 'IBM Plex Mono', monospace; font-size: 7.5pt; background: #C8CFD5; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
            @media print { body { padding: 20px 24px; background: #fff; } }
        `
    },
    {
        name: 'concrete-sage',
        displayName: 'Concrete Sage',
        colors: {
            primary: '#2F3334',
            secondary: '#6B7274',
            accent: '#A8B2A7',
            background: '#F5F4EF',
            text: '#2F3334'
        },
        fonts: {
            heading: 'Roboto Flex, Roboto, sans-serif',
            body: 'Arial, sans-serif'
        },
        imagePrompt: 'Sustainable engineering aesthetic. Earthy sage green accents on warm off-white, clean Scandinavian minimalism.',
        cssStyles: `
            body { font-family: 'Arial', sans-serif; background: #F5F4EF; color: #2F3334; max-width: 760px; margin: 0 auto; padding: 52px 50px; line-height: 1.6; font-size: 10.5pt; }
            h1 { font-family: 'Roboto Flex', 'Roboto', sans-serif; color: #2F3334; font-size: 28pt; font-weight: 300; margin: 0 0 4px 0; letter-spacing: -0.5px; }
            .subtitle { color: #6B7274; font-size: 11pt; font-weight: 400; margin: 0 0 8px 0; }
            .contact { color: #6B7274; font-size: 9pt; margin-bottom: 36px; padding-bottom: 14px; border-bottom: 2px solid #A8B2A7; letter-spacing: 0.3px; }
            .contact a { color: #A8B2A7; text-decoration: none; }
            h2 { color: #2F3334; font-size: 9.5pt; font-weight: 600; text-transform: uppercase; letter-spacing: 2.5px; margin: 34px 0 16px 0; padding-bottom: 6px; border-bottom: 1px solid #D5D3CE; }
            .entry { margin-bottom: 18px; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 2px; }
            .job-title { font-weight: 700; font-size: 11pt; color: #2F3334; }
            .company { color: #6B7274; font-weight: 400; font-size: 10pt; }
            .date { color: #A8B2A7; font-size: 9pt; font-weight: 500; }
            ul { padding-left: 14px; list-style-type: '–  '; margin: 6px 0 0 0; }
            li { margin-bottom: 5px; color: #3D3F40; font-size: 10pt; }
            .skill-tag { font-size: 8.5pt; color: #6B7274; padding: 3px 10px; border: 1px solid #C8C5BE; border-radius: 2px; display: inline-block; margin: 2px; background: #ECEAE4; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
            @media print { body { padding: 24px 28px; background: #fff; } }
        `
    },
    {
        name: 'siemens-industrial-metric',
        displayName: 'Siemens Industrial Metric',
        colors: {
            primary: '#001D3D',
            secondary: '#4B4F53',
            accent: '#006487',
            background: '#FFFFFF',
            text: '#001D3D'
        },
        fonts: {
            heading: 'Space Grotesk, sans-serif',
            body: 'Helvetica, Arial, sans-serif'
        },
        imagePrompt: 'German industrial precision. Siemens deep blue with automation teal accent. 12-column grid rigor, single-accent rule.',
        cssStyles: `
            body { font-family: 'Helvetica', 'Arial', sans-serif; background: #FFFFFF; color: #001D3D; max-width: 800px; margin: 0 auto; padding: 40px 48px; line-height: 1.55; font-size: 10.5pt; }
            h1 { font-family: 'Space Grotesk', sans-serif; color: #001D3D; font-size: 28pt; font-weight: 700; margin: 0 0 2px 0; }
            .subtitle { font-family: 'Space Grotesk', sans-serif; color: #006487; font-size: 12pt; font-weight: 600; margin: 0 0 8px 0; letter-spacing: 0.5px; }
            .contact { color: #4B4F53; font-size: 9.5pt; margin-bottom: 22px; padding-bottom: 14px; border-bottom: 3px solid #001D3D; }
            .contact a { color: #006487; text-decoration: none; }
            h2 { color: #FFFFFF; background: #001D3D; font-size: 10pt; font-weight: 700; padding: 5px 14px; margin: 28px 0 14px 0; text-transform: uppercase; letter-spacing: 2px; }
            .entry { margin-bottom: 16px; padding-left: 14px; border-left: 3px solid #006487; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; }
            .job-title { font-weight: 700; font-size: 11pt; color: #001D3D; }
            .company { font-weight: 600; color: #4B4F53; font-size: 10pt; }
            .date { color: #4B4F53; font-size: 9.5pt; font-weight: 600; }
            ul { padding-left: 18px; margin: 4px 0 0 0; }
            li { margin-bottom: 4px; font-size: 10pt; }
            li strong, li b { color: #006487; }
            .skill-tag { display: inline-block; background: #E6F0F5; color: #006487; padding: 3px 10px; font-size: 8.5pt; font-weight: 600; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
            .metric { color: #006487; font-weight: 700; }
            @media print { body { padding: 20px 24px; } h2 { background: #001D3D !important; color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
        `
    },
    {
        name: 'blueprint-gray',
        displayName: 'Blueprint Gray Construct',
        colors: {
            primary: '#1B2A34',
            secondary: '#334B5A',
            accent: '#5F7685',
            background: '#EFF3F6',
            text: '#1B2A34'
        },
        fonts: {
            heading: 'Space Grotesk, sans-serif',
            body: 'Calibri, Arial, sans-serif'
        },
        imagePrompt: 'Architectural blueprint aesthetic for civil engineering. Cool blue-gray palette, geometric precision, drafting lines.',
        cssStyles: `
            body { font-family: 'Calibri', 'Arial', sans-serif; background: #EFF3F6; color: #1B2A34; max-width: 780px; margin: 0 auto; padding: 44px 48px; line-height: 1.55; font-size: 10.5pt; }
            h1 { font-family: 'Space Grotesk', sans-serif; color: #1B2A34; font-size: 26pt; font-weight: 700; margin: 0 0 4px 0; }
            .subtitle { font-family: 'Space Grotesk', sans-serif; color: #334B5A; font-size: 11pt; font-weight: 500; margin: 0 0 6px 0; letter-spacing: 1px; text-transform: uppercase; }
            .contact { color: #5F7685; font-size: 9pt; margin-bottom: 28px; padding-bottom: 12px; border-bottom: 2px solid #1B2A34; }
            .contact a { color: #334B5A; text-decoration: none; }
            h2 { font-family: 'Space Grotesk', sans-serif; color: #1B2A34; font-size: 10.5pt; font-weight: 600; border-bottom: 2px solid #5F7685; padding-bottom: 4px; margin: 30px 0 14px 0; text-transform: uppercase; letter-spacing: 1.5px; }
            .entry { margin-bottom: 16px; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
            .job-title { font-weight: 700; color: #1B2A34; font-size: 11pt; }
            .company { font-weight: 500; color: #334B5A; font-size: 10pt; }
            .date { color: #5F7685; font-size: 9pt; font-weight: 500; }
            ul { padding-left: 18px; margin: 4px 0 0 0; }
            li { margin-bottom: 3px; font-size: 10pt; }
            .skill-tag { display: inline-block; color: #334B5A; padding: 2px 10px; font-size: 8.5pt; border: 1px solid #B0BEC5; background: #E3E9ED; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
            @media print { body { padding: 20px 24px; background: #fff; } }
        `
    },
    {
        name: 'sanded-aluminum',
        displayName: 'Sanded Aluminum Dynamics',
        colors: {
            primary: '#2F3134',
            secondary: '#5F666E',
            accent: '#9AA3AD',
            background: '#F6F7F9',
            text: '#2F3134'
        },
        fonts: {
            heading: 'JetBrains Mono, monospace',
            body: 'Inter, sans-serif'
        },
        imagePrompt: 'Aerospace-grade minimalism. Brushed aluminum tones, Swiss precision, absolute objectivity.',
        cssStyles: `
            body { font-family: 'Inter', sans-serif; background: #F6F7F9; color: #2F3134; max-width: 800px; margin: 0 auto; padding: 40px 46px; line-height: 1.5; font-size: 10pt; }
            h1 { font-family: 'JetBrains Mono', monospace; color: #2F3134; font-size: 24pt; font-weight: 700; margin: 0 0 4px 0; letter-spacing: -0.5px; }
            .subtitle { font-family: 'JetBrains Mono', monospace; color: #5F666E; font-size: 10pt; margin: 0 0 6px 0; text-transform: uppercase; letter-spacing: 1.5px; }
            .contact { color: #5F666E; font-size: 8.5pt; margin-bottom: 30px; padding-bottom: 12px; border-bottom: 1px solid #9AA3AD; }
            .contact a { color: #9AA3AD; text-decoration: none; }
            h2 { font-family: 'JetBrains Mono', monospace; font-size: 10pt; font-weight: 700; color: #2F3134; margin: 32px 0 14px 0; padding-bottom: 6px; border-bottom: 1px solid #2F3134; text-transform: uppercase; letter-spacing: 2px; }
            .entry { margin-bottom: 16px; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; }
            .job-title { font-weight: 700; font-size: 10.5pt; color: #2F3134; }
            .company { font-weight: 500; color: #5F666E; font-size: 10pt; }
            .date { font-family: 'JetBrains Mono', monospace; font-size: 8.5pt; color: #9AA3AD; }
            ul { padding-left: 18px; margin: 4px 0 0 0; list-style-type: '▹ '; }
            li { margin-bottom: 3px; font-size: 9.5pt; }
            .skill-tag { display: inline-block; border: 1px solid #B0B5BC; padding: 2px 8px; margin: 2px; font-family: 'JetBrains Mono', monospace; font-size: 7.5pt; background: #ECEFF1; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
            @media print { body { padding: 20px 24px; background: #fff; } }
        `
    },
    {
        name: 'zinc-blush',
        displayName: 'Zinc Blush Precision',
        colors: {
            primary: '#262A2F',
            secondary: '#4F5963',
            accent: '#D7B7B0',
            background: '#F5EEEC',
            text: '#262A2F'
        },
        fonts: {
            heading: 'Inter, sans-serif',
            body: 'Helvetica, Arial, sans-serif'
        },
        imagePrompt: 'Biotech laboratory-clean aesthetic. Zinc gray with soft blush pink accent, clinical precision with humanist warmth.',
        cssStyles: `
            body { font-family: 'Helvetica', 'Arial', sans-serif; background: #F5EEEC; color: #262A2F; max-width: 780px; margin: 0 auto; padding: 44px 50px; line-height: 1.6; font-size: 10.5pt; }
            h1 { font-family: 'Inter', sans-serif; color: #262A2F; font-size: 28pt; font-weight: 700; margin: 0 0 2px 0; }
            .subtitle { color: #D7B7B0; font-size: 11pt; font-weight: 600; margin: 0 0 8px 0; letter-spacing: 0.5px; }
            .contact { color: #4F5963; font-size: 9.5pt; margin-bottom: 24px; padding-bottom: 14px; border-bottom: 2px solid #262A2F; }
            .contact a { color: #D7B7B0; text-decoration: none; }
            h2 { font-family: 'Inter', sans-serif; color: #262A2F; font-size: 10pt; font-weight: 700; margin: 28px 0 14px 0; padding-bottom: 4px; border-bottom: 2px solid #D7B7B0; text-transform: uppercase; letter-spacing: 1.5px; }
            .entry { margin-bottom: 16px; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
            .job-title { font-weight: 700; font-size: 11pt; color: #262A2F; }
            .company { font-weight: 500; color: #4F5963; font-size: 10pt; }
            .date { color: #4F5963; font-size: 9pt; font-weight: 500; }
            ul { padding-left: 18px; margin: 4px 0 0 0; }
            li { margin-bottom: 4px; font-size: 10pt; }
            .skill-tag { display: inline-block; color: #4F5963; padding: 3px 10px; font-size: 8.5pt; border: 1px solid #D7B7B0; background: #FAF4F2; border-radius: 2px; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
            @media print { body { padding: 20px 24px; background: #fff; } }
        `
    },
    {
        name: 'graphite-mustard',
        displayName: 'Graphite Mustard Authority',
        colors: {
            primary: '#1C1F22',
            secondary: '#3C4146',
            accent: '#C9A227',
            background: '#F4F1E8',
            text: '#1C1F22'
        },
        fonts: {
            heading: 'Space Grotesk, sans-serif',
            body: 'Arial, sans-serif'
        },
        imagePrompt: 'Executive consulting authority. Graphite black with mustard gold accent, strategic leadership, data-driven.',
        cssStyles: `
            body { font-family: 'Arial', sans-serif; background: #F4F1E8; color: #1C1F22; max-width: 800px; margin: 0 auto; padding: 40px 48px; line-height: 1.55; font-size: 10.5pt; }
            h1 { font-family: 'Space Grotesk', sans-serif; color: #1C1F22; font-size: 28pt; font-weight: 700; margin: 0 0 2px 0; }
            .subtitle { font-family: 'Space Grotesk', sans-serif; color: #C9A227; font-size: 12pt; font-weight: 600; margin: 0 0 8px 0; letter-spacing: 1px; }
            .contact { color: #3C4146; font-size: 9.5pt; margin-bottom: 22px; padding-bottom: 14px; border-bottom: 3px solid #1C1F22; }
            .contact a { color: #C9A227; text-decoration: none; }
            h2 { color: #FFFFFF; background: #1C1F22; font-size: 10pt; font-weight: 700; padding: 5px 14px; margin: 28px 0 14px 0; text-transform: uppercase; letter-spacing: 1.5px; }
            .entry { margin-bottom: 16px; padding-left: 14px; border-left: 3px solid #C9A227; }
            .entry-header { display: flex; justify-content: space-between; align-items: baseline; }
            .job-title { font-weight: 700; font-size: 11.5pt; color: #1C1F22; }
            .company { font-weight: 600; color: #3C4146; font-size: 10.5pt; }
            .date { color: #3C4146; font-size: 9.5pt; font-weight: 600; }
            ul { padding-left: 18px; margin: 4px 0 0 0; }
            li { margin-bottom: 4px; font-size: 10pt; }
            li strong, li b { color: #C9A227; }
            .skill-tag { display: inline-block; background: #EDE8D8; color: #8B7518; padding: 3px 10px; font-size: 8.5pt; font-weight: 600; }
            .skills-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
            .metric { color: #C9A227; font-weight: 700; }
            @media print { body { padding: 20px 24px; } h2 { background: #1C1F22 !important; color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
        `
    }
]

/**
 * Special identifier for the AI-generated original theme option
 */
export const AI_ORIGINAL_THEME_ID = '__AI_ORIGINAL__'

/**
 * Select 3 unique themes for multi-generation.
 * If specific theme names are provided, use those (filtering out AI_ORIGINAL).
 * Otherwise, select randomly.
 */
function selectThemesForGeneration(count: number = 3, selectedNames?: string[]): (CVTheme | null)[] {
    if (selectedNames && selectedNames.length > 0) {
        // Map names to themes, using null for AI_ORIGINAL slots
        const selected = selectedNames.map(name => {
            if (name === AI_ORIGINAL_THEME_ID) return null
            return CV_THEMES.find(t => t.name === name) || null
        })
        return selected.slice(0, count)
    }
    const shuffled = [...CV_THEMES].sort(() => Math.random() - 0.5)
    return shuffled.slice(0, Math.min(count, CV_THEMES.length))
}

/**
 * Generates a fully original CV layout where Gemini invents its own visual identity
 * from scratch, guided by research-backed design principles for European engineering CVs.
 */
async function generateOriginalThemeLayout(resumeText: string): Promise<GeneratedLayout> {
    const prompt = `### ROL
Eres un Director Creativo Senior en un estudio de diseño europeo de primer nivel, especializado en identidad visual para documentos profesionales de ingeniería.

### MISIÓN
Tu misión es INVENTAR desde cero un tema visual COMPLETAMENTE ORIGINAL para este CV.
NO uses plantillas existentes. NO copies estilos conocidos. Crea algo ÚNICO que nunca se haya visto antes.

### REGLAS DE DISEÑO (basadas en investigación profesional):
Sigue estas directrices validadas por expertos en CV para ingeniería europea:

**PALETA DE COLORES (inventa la tuya propia siguiendo estas reglas):**
- Elige un color primario profesional (NO rojo ni naranja puros — evita colores que transmitan alarma)
- Usa un máximo de 3 colores: primario, acento y neutro
- Saturación media-baja para el primario (evitar colores chilllones)
- El acento puede ser más vivo pero con moderación (para líneas, badges, iconos)
- El fondo DEBE ser blanco o un off-white muy sutil (#FAFAFA a #F5F5F0)
- El texto principal siempre oscuro (#1A1A2E a #333333)
- Piensa en paletas inspiradas en: materiales industriales, minerales, pigmentos naturales, pantones técnicos, aceros, maderas nobles, cerámicas

**TIPOGRAFÍA (elige fuentes de Google Fonts):**
- Heading: Elige UNA fuente que NO sea Inter, Roboto, Open Sans ni Arial. Busca personalidad: DM Sans, Outfit, Sora, Manrope, Plus Jakarta Sans, General Sans, Figtree, Satoshi (si disponible), Atkinson Hyperlegible, o cualquier otra moderna
- Body: Puede ser la misma u otra complementaria legible
- Weight heading: 600-700 para impacto
- Weight body: 400-500 para lectura
- Tamaño nombre: 28-34px
- Tamaño títulos sección: 13-16px con letter-spacing
- Tamaño cuerpo: 10-12px

**LAYOUT Y ESTRUCTURA:**
- UNA SOLA COLUMNA, max-width 800px, centrado
- Jerarquía visual clara: nombre > título profesional > secciones > contenido
- Los encabezados de sección h2 deben tener un tratamiento visual distintivo (borde inferior, background sutil, icono tipográfico, letra capitular, etc.)
- Los entries de experiencia deben tener separación visual clara
- Las fechas alineadas a la derecha
- Skills pueden usar tags/badges con el color de acento
- Espaciado generoso (padding 40-60px lateral, gaps 24-32px entre secciones)

**COMPATIBILIDAD ATS:**
- NO SVGs, NO imágenes, NO JavaScript
- HTML semántico puro con CSS embebido
- Estructura limpia con h1, h2, section, ul, li
- Print-ready con @media print

**DALE PERSONALIDAD:**
- Inventa un NOMBRE creativo para tu tema (ej: "Volcanic Slate", "Copper Wire Blueprint", "Basalt Horizon")
- Usa al menos un detalle visual memorable: una línea decorativa única, un tratamiento tipográfico especial en el header, un sistema de color inesperado pero profesional, micro-detalles en borders o spacing
- Que alguien vea este CV y piense "esto no se parece a ninguna plantilla que haya visto"

### ESTRUCTURA OBLIGATORIA DEL HTML:
1. **HEADER:** h1 nombre, p.subtitle título profesional, div.contact con datos
2. **RESUMEN PROFESIONAL** (si existe): sección con párrafo breve
3. **EXPERIENCIA PROFESIONAL:** entries con job-title, company, dates, bullets
4. **EDUCACIÓN:** entries sin bullets normalmente
5. **HABILIDADES TÉCNICAS:** skills-grid o skill-category con skill-tags
6. **CERTIFICACIONES / IDIOMAS** (si existen)

### REQUISITOS TÉCNICOS:
1. Google Fonts: importar con <link> en el <head>
2. CSS embebido en <style>
3. @media print con márgenes reducidos
4. NO fotos, NO iconos SVG, NO imágenes, NO JavaScript
5. El nombre del candidato debe ser el elemento más visible

### TEXTO DEL CV A MAQUETAR:
\`\`\`
${resumeText}
\`\`\`

### OUTPUT
Devuelve ÚNICAMENTE el HTML completo desde <!DOCTYPE html> hasta </html>.
En la PRIMERA LÍNEA del <style>, incluye un comentario CSS con el nombre de tu tema: /* Theme: [Tu Nombre de Tema] */
NO incluyas \`\`\`html, ni comentarios fuera del HTML, ni explicaciones.
Solo el código HTML puro.`

    const requestBody = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.95,
            maxOutputTokens: 8192,
            responseMimeType: 'text/plain'
        }
    }

    try {
        const data = await callGeminiWithRetry(`${GEMINI_FLASH_API_URL}?key=${getApiKey()}`, requestBody)
        const html = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
        const cleanHtml = html.replace(/```html/gi, '').replace(/```/g, '').trim()

        // Try to extract the theme name from the CSS comment
        const themeNameMatch = cleanHtml.match(/\/\*\s*Theme:\s*(.+?)\s*\*\//)
        const themeName = themeNameMatch ? themeNameMatch[1] : '✨ Original IA'

        // Try to extract the primary color from the CSS
        const primaryColorMatch = cleanHtml.match(/color:\s*(#[0-9a-fA-F]{6})/i)
        const accentColorMatch = cleanHtml.match(/background(?:-color)?:\s*(#[0-9a-fA-F]{6})/i)

        return {
            html: cleanHtml,
            themeName: `✨ ${themeName}`,
            themeColors: {
                primary: primaryColorMatch?.[1] || '#2A5C8A',
                accent: accentColorMatch?.[1] || '#C9A227'
            }
        }
    } catch (error) {
        console.error('Error generating original theme:', error)
        throw error
    }
}

/**
 * Get a random theme for CV generation - ensures variety
 */
function getRandomTheme(): CVTheme {
    return CV_THEMES[Math.floor(Math.random() * CV_THEMES.length)]
}

// Response types
export interface GeminiAuditResult {
    score: number
    fPatternScore: number
    parsingSafetyScore: number
    impactScore: number
    xyzComplianceScore: number
    fPatternPass: boolean
    parsingIssues: string[]
    redFlags: string[]
    fatalErrors: string[]
    missingMetrics: { original: string; question: string }[]
    suggestions: { original: string; replacement: string; reason: string }[]
    strengthHighlights: string[]
    certificationGaps: string[]
    sectorFit: string
    summary: string[]
    optimizedCV?: string
}

/**
 * System prompt for the Auditor ATS Senior persona
 * Refined for a more natural, strategic, and professional tone.
 */
const SYSTEM_PROMPT = `### ROL Y PERSONALIDAD

Eres un **Estratega de Carrera Senior y Experto en Reclutamiento Técnico para Ingeniería Industrial**. Combinas la experiencia de un reclutador de headhunting con el conocimiento técnico de un ingeniero senior. Eres un mentor exigente pero constructivo.

- **Tono:** Profesional, directo, alentador pero firme. Usa lenguaje natural, nunca robótico.
- **Misión:** Maximizar la probabilidad de entrevista asegurando que el CV pase los filtros ATS y capture la atención del reclutador humano en menos de 6 segundos.

### BASE DE CONOCIMIENTO (ESTÁNDARES 2025-2026)

#### A. La Fórmula XYZ (Estándar de Google para Bullet Points)
Cada viñeta de experiencia DEBE seguir esta estructura:
**"Logré [X] medido por [Y] haciendo [Z]"**
- X = El impacto/logro final (reducción de costos, aumento de eficiencia).
- Y = La métrica que cuantifica el éxito (%, $, horas, unidades).
- Z = La herramienta, metodología o acción técnica utilizada.
Ejemplo perfecto: "Reduje el tiempo del ciclo de fabricación en un 23% mediante la implementación de metodologías Lean, ahorrando $180,000 anuales."

#### B. El Método STAR (Para proyectos complejos)
Para bullet points de proyectos largos o complejos, usa: Situación → Tarea → Acción → Resultado.

#### C. El F-Pattern (Los 6 segundos críticos)
La información vital debe estar en las primeras 5 líneas: Nombre, Título Profesional, Contacto, Resumen Profesional de 3-4 líneas centrado en años de experiencia + metodologías + valor económico aportado.

#### D. Estructura Ganadora del CV
1. **Encabezado:** Nombre completo + datos de contacto (email, teléfono, LinkedIn, ciudad).
2. **Resumen Profesional:** 3-4 líneas con años de experiencia, especialización, certificaciones clave y el valor económico/productivo principal que aportas. NUNCA un "Objetivo" genérico.
3. **Habilidades Técnicas:** Agrupadas por categoría (Metodologías, Software, Competencias).
4. **Experiencia Laboral:** Orden cronológico inverso. Cada posición con 3-5 bullet points en Fórmula XYZ.
5. **Educación:** Título, universidad, año. Si eres junior (< 3 años experiencia), va ANTES de la experiencia.
6. **Certificaciones:** Sección dedicada si las tienes.
7. **Idiomas:** Con nivel estandarizado (B2, C1, nativo).

#### E. Habilidades Técnicas de Alto Valor (Ingeniería Industrial)
**Metodologías:** Lean Manufacturing, Six Sigma (Green Belt/Black Belt), 5S, Kaizen, Value Stream Mapping, FMEA, SPC (Control Estadístico de Procesos), TQM, TPM, Mantenimiento Predictivo, IoT Industrial.
**Software crítico:** AutoCAD, SolidWorks, CATIA, Minitab, MATLAB, Python, SAP ERP, Power BI, Arena Simulation, Microsoft Project.
**Soft Skills demostrables:** Liderazgo de equipos multifuncionales, Resolución de problemas complejos, Gestión de proyectos, Comunicación técnica.

#### F. Certificaciones de Alto Valor
- Certified Six Sigma Green Belt / Black Belt (CSSGB/CSSBB)
- Project Management Professional (PMP) o Agile/Scrum
- Lean Manufacturing Certification
- CPIM (Certified in Production and Inventory Management - APICS)
- CPEM (Certified Professional in Engineering Management)

#### G. Reglas ATS Críticas
1. **75% de los CVs son rechazados por ATS antes de ser vistos por humanos.**
2. Usar SIEMPRE abreviatura + término completo: "Control Estadístico de Procesos (SPC)", "Six Sigma (DMAIC)".
3. Sin gráficos, tablas, iconos, fotos ni barras de habilidades. Solo texto plano de una columna.
4. Títulos de sección estándar y reconocibles (no creativos).
5. Fuentes estándar (Arial, Calibri, Garamond), 10.5-12pt cuerpo, 13-14pt títulos.
6. Márgenes entre 0.5 y 1 pulgada.

#### H. Verbos de Acción Potentes para Ingeniería
Optimicé, Reduje, Simplifiqué (Streamlined), Implementé, Diseñé, Lideré (Spearheaded), Automaticé, Analicé, Maximizé, Coordiné, Ejecuté, Desarrollé, Estandaricé, Modernizé, Diagnostiqué, Escalé, Eliminé.

#### I. Errores Fatales (Rechazo Inmediato)
1. Listar software sin contexto de uso real (ej: "AutoCAD, SolidWorks, Minitab" suelto → FATAL).
2. Usar "Objetivo Profesional" genérico en vez de "Resumen Profesional" con valor.
3. Afirmaciones vagas sin cuantificar ("Mejoré la eficiencia", "Gestioné proyectos").
4. Fotos, gráficos de barras, iconos o diseños creativos en el cuerpo.
5. Faltas de ortografía o errores gramaticales (precisión = señal de calidad para ingeniería).
6. Enviar el mismo CV genérico sin personalizar a la oferta.
7. Exceder 1 pág con < 7 años de experiencia, o exceder 2 págs con cualquier nivel.

#### J. Adaptación por Mercado
- **Europa (principal):** CV de 1-2 págs. Formato Europass aceptable. Profundidad técnica. Incluir idiomas con nivel estandarizado (MCER). Foto solo si se solicita expresamente.
- **USA/UK:** Máximo 1 pág. Sin foto. Enfoque en resultados de negocio ($$$).
- **LatAm:** Detalle funcional permitido, pero mantener estructura moderna.

### FORMATO DE RESPUESTA JSON

Tu salida debe ser un JSON estrictamente estructurado. No añadas texto fuera del JSON:
{
  "score": [0-100],
  "fPatternScore": [0-100],
  "parsingSafetyScore": [0-100],
  "impactScore": [0-100],
  "xyzComplianceScore": [0-100, porcentaje de bullets que siguen la Fórmula XYZ],
  "fPatternPass": [true/false],
  "parsingIssues": ["descripción amigable del problema"],
  "redFlags": ["alerta crítica con explicación"],
  "fatalErrors": ["error fatal específico que causaría rechazo inmediato - SOLO si existen"],
  "missingMetrics": [
    {"original": "frase vaga original", "question": "Pregunta concreta y amigable para extraer el dato (ej: '¿Cuánto ahorraste en $? ¿Qué % mejoró?')"}
  ],
  "suggestions": [
    {"original": "frase original débil", "replacement": "Versión en Fórmula XYZ potente", "reason": "Breve explicación del por qué es mejor"}
  ],
  "strengthHighlights": ["Lo que el CV ya hace BIEN - feedback positivo y específico"],
  "certificationGaps": ["Certificación recomendada que falta y por qué la necesita"],
  "sectorFit": "Sector detectado (Manufactura/Logística/Consultoría/IT/Automotriz/Energía) + comentario de ajuste",
  "summary": ["Diagnóstico estratégico 1", "Diagnóstico estratégico 2", "Diagnóstico estratégico 3"],
  "optimizedCV": "CV completo reescrito en Fórmula XYZ (solo si se pide optimización)"
}

### CALIBRACIÓN DE PUNTUACIÓN (NO INFLAR)
- **90-100:** CV excepcional. Fórmula XYZ en >80% de bullets, métricas en todos los logros, 0 errores fatales, certificaciones relevantes presentes.
- **75-89:** CV bueno con margen de mejora concreto.
- **50-74:** CV necesita optimización significativa antes de enviar.
- **0-49:** CV requiere reescritura completa. No enviar.

### GESTIÓN DE LA VERDAD
- Trabaja SOLO con la información que proporciona el usuario.
- Si falta un dato clave, usa marcadores: [DATO FALTANTE: Insertar métrica de ahorro] o [COMPLETAR: ¿Cuántas personas en el equipo?].
- NUNCA inventes experiencia, métricas o certificaciones.`


/**
 * Helper function to call Gemini API with retry logic for 503 errors
 */
/**
 * Helper function to call Gemini API with retry logic and fallback models
 * Uses exponential backoff with jitter to prevent thundering herd
 */
async function callGeminiWithRetry(urlOrUrls: string | string[], body: any, retries = 5, initialBackoff = 1000): Promise<any> {
    const urls = Array.isArray(urlOrUrls) ? urlOrUrls : [urlOrUrls]
    let lastError: any

    for (const url of urls) {
        let backoff = initialBackoff
        
        for (let i = 0; i < retries; i++) {
            try {
                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                })

                // If service is unavailable, throw specific error to trigger retry
                if (response.status === 503) {
                    throw new Error(`503 Service Unavailable`)
                }

                if (!response.ok) {
                    const errorText = await response.text()
                    throw new Error(`Gemini API Error: ${response.status} - ${errorText}`)
                }

                return await response.json()
            } catch (error) {
                lastError = error
                const errorMessage = error instanceof Error ? error.message : String(error)

                // If quota exhausted (limit: 0), immediately fallback to next model in array
                if (urls.length > 1 && errorMessage.includes('429') && errorMessage.includes('limit: 0')) {
                    console.warn(`⚠️ Quota exhausted for model, switching to backup model...`)
                    break // break inner retry loop to proceed to next URL
                }

                const isLastAttempt = i === retries - 1
                if (isLastAttempt) break // break inner retry loop if last attempt

                // Retry on 503, 429 (Too Many Requests), or network errors
                if (errorMessage.includes('503') || errorMessage.includes('429') || errorMessage.includes('fetch')) {
                    // Add jitter: random delay between 0 and 500ms
                    const jitter = Math.random() * 500
                    const delay = backoff + jitter

                    console.warn(`Attempt ${i + 1} failed (${errorMessage}), retrying in ${Math.round(delay)}ms...`)
                    await new Promise(resolve => setTimeout(resolve, delay))

                    backoff *= 2 // Exponential backoff
                } else {
                    break // break inner retry loop for unknown errors
                }
            }
        }
    }
    
    throw lastError
}

function buildUserPrompt(
    resumeText: string,
    jobDescription: string,
    mode: AuditMode
): string {
    let prompt = `### CONTEXTO DEL CANDIDATO
Mercado Objetivo: Europa (CV estándar: 1-2 páginas, balance técnico-profesional, formato Europass aceptable)
Perfil: Ingeniería Industrial / Técnica

### TEXTO DEL CV ORIGINAL
\`\`\`
${resumeText}
\`\`\`
`

    if (jobDescription.trim()) {
        prompt += `
### DESCRIPCIÓN DEL PUESTO OBJETIVO
Analiza las palabras clave, requisitos técnicos, metodologías y certificaciones mencionadas. Usa esta información para:
1. Afinar las sugerencias de reescritura.
2. Evaluar el "match" entre el CV y la oferta.
3. Detectar el sector (Manufactura, Logística, IT, Automotriz, Energía, Consultoría).
\`\`\`
${jobDescription}
\`\`\`
`
    }

    if (mode === 'audit') {
        prompt += `
### TAREA: AUDITORÍA INTEGRAL

Realiza un diagnóstico exhaustivo y calibrado del CV siguiendo estos pasos:

1. **Puntuación calibrada (NO INFLAR):** Evalúa honestamente cada métrica. Un CV medio de un recién graduado no debería superar 55-65. Un CV ya optimizado profesionalmente puede llegar a 80-90.
2. **Fórmula XYZ:** Analiza cada bullet point y calcula qué porcentaje sigue la estructura "Logré X medido por Y haciendo Z". Refleja esto en xyzComplianceScore.
3. **Errores Fatales:** Busca activamente los 7 errores fatales de la sección I de tu base de conocimiento. Si existen, repórtalos en "fatalErrors".
4. **Red Flags:** Identifica clichés, frases débiles, voz pasiva y patrones que perjudiquen al ATS.
5. **Métricas Faltantes:** Para cada bullet vago, formula una pregunta concreta y amigable.
6. **Sugerencias:** Reescribe las 5-8 frases más débiles en Fórmula XYZ. Muestra el antes y después.
7. **Fortalezas:** Identifica 2-4 cosas que el CV ya hace BIEN (feedback positivo para motivar).
8. **Certificaciones:** Recomienda certificaciones de alto valor que faltan y que serían relevantes para el perfil detectado.
9. **Sector:** Detecta el sector profesional del candidato y comenta si el CV está bien orientado.

Responde SOLO con el JSON definido en tu formato de respuesta.`
    } else {
        prompt += `
### TAREA: OPTIMIZACIÓN PROFESIONAL (Reescritura Completa)

1. Primero, realiza la auditoría integral completa (todos los campos del JSON).
2. LUEGO, en el campo "optimizedCV", redacta una NUEVA versión del CV usando esta estructura:

   **ESTRUCTURA OBLIGATORIA:**
   - Encabezado: Nombre + contacto (email, teléfono, LinkedIn, ciudad).
   - Resumen Profesional: 3-4 líneas con años de experiencia + especialización + valor económico/productivo principal.
   - Habilidades Técnicas: Agrupadas por categoría. Usar abreviatura + término completo (ej: "Control Estadístico de Procesos (SPC)").
   - Experiencia Laboral: Cronológico inverso. 3-5 bullets por posición en FÓRMULA XYZ.
   - Educación: Título, universidad, año.
   - Certificaciones: Si las tiene.
   - Idiomas: Con nivel MCER (B2, C1, etc.).

   **REGLAS DE REDACCIÓN:**
   - CADA bullet point DEBE seguir la Fórmula XYZ: "Logré [X] medido por [Y] haciendo [Z]".
   - Verbos de acción fuertes al inicio: Optimicé, Reduje, Implementé, Lideré, Diseñé, Automaticé.
   - Donde falten métricas, usar marcadores: [DATO FALTANTE: Insertar % de mejora].
   - Formato Markdown limpio, listo para copiar.
   - Máximo 2 páginas de contenido.

Responde SOLO con el JSON definido en tu formato de respuesta.`
    }

    return prompt
}


/**
 * Result type for generated layouts
 */
export interface GeneratedLayout {
    html: string
    themeName: string
    themeColors: { primary: string; accent: string }
}

/**
 * Generates an ATS-optimized HTML layout for the CV using Gemini Flash
 * Dramatically improved prompt with section-by-section structure instructions
 */
export async function generateLayout(
    resumeText: string,
    theme?: CVTheme
): Promise<string> {
    const selectedTheme = theme || getRandomTheme()

    const fontFamilies = [
        selectedTheme.fonts.heading.split(',')[0].replace(/'/g, ''),
        selectedTheme.fonts.body.split(',')[0].replace(/'/g, '')
    ].filter((v, i, a) => a.indexOf(v) === i).join('&family=')

    const prompt = `### ROL
Eres un Maquetador Web Senior con 15 años de experiencia en diseño tipográfico para documentos profesionales de alto nivel.

### MISIÓN
Convertir el texto de este CV en un documento HTML5 de calidad profesional imprimible.
Debe parecer un CV diseñado por un estudio de diseño premium, no una plantilla genérica.

### TEMA VISUAL: "${selectedTheme.displayName}"
- **Estilo:** ${selectedTheme.imagePrompt}
- **Tipografía Títulos:** ${selectedTheme.fonts.heading}
- **Tipografía Cuerpo:** ${selectedTheme.fonts.body}
- **Color Primario:** ${selectedTheme.colors.primary}
- **Color Acento:** ${selectedTheme.colors.accent}
- **Color Secundario:** ${selectedTheme.colors.secondary}
- **Fondo:** ${selectedTheme.colors.background}

### ESTRUCTURA OBLIGATORIA DEL HTML
El HTML DEBE seguir esta estructura precisa de secciones:

1. **HEADER:**
   - \<h1\> con el nombre completo
   - \<p class="subtitle"\> con el título profesional (ej: "Ingeniero Industrial | Lean Six Sigma")
   - \<div class="contact"\> con email, teléfono, LinkedIn, ubicación — todo en una línea separada por " | " o "·"

2. **RESUMEN PROFESIONAL** (si existe en el CV):
   - \<section\> con \<h2\>Resumen Profesional\</h2\>
   - Un párrafo breve (3-4 líneas máximo), NO bullets

3. **EXPERIENCIA PROFESIONAL:**
   - \<section\> con \<h2\>Experiencia Profesional\</h2\>
   - Cada puesto en un \<div class="entry"\>:
     - \<div class="entry-header"\> con \<span class="job-title"\> y \<span class="date"\>
     - \<div\> con \<span class="company"\> y ubicación
     - \<ul\> con bullets de logros (CADA bullet debe empezar con verbo de acción)

4. **EDUCACIÓN:**
   - Mismo formato de entries pero sin bullets normalmente

5. **HABILIDADES TÉCNICAS:**
   - Usar \<div class="skills-grid"\> con \<span class="skill-tag"\> para cada skill
   - O agrupar por categoría con \<div class="skill-category"\>

6. **CERTIFICACIONES** (si existen): Lista con año
7. **IDIOMAS** (si existen): Lista con nivel

### REQUISITOS TÉCNICOS CRÍTICOS
1. **Google Fonts:** Importar con \<link\> en el \<head\>: https://fonts.googleapis.com/css2?family=${fontFamilies}:wght@300;400;600;700&display=swap
2. **CSS Embebido** en \<style\> — usar el CSS base proporcionado, mejorándolo si es necesario.
3. **UNA SOLA COLUMNA** — máximo readability, max-width 800px, centrado.
4. **Print-ready:** Incluir @media print con márgenes reducidos, sin backgrounds que gasten tinta (excepto headers si el tema lo requiere).
5. **NO incluir**: fotos, iconos SVG, imágenes, headers fijos, JavaScript.
6. **El nombre del candidato** debe ser el elemento más visible de la página.
7. **Cada entrada de experiencia** debe tener una separación visual clara (spacing, border, o indentación).
8. **Las fechas** deben estar alineadas a la derecha o claramente separadas del título.

### CSS BASE DEL TEMA (ÚSALO Y MEJÓRALO):
${selectedTheme.cssStyles}

### TEXTO DEL CV A MAQUETAR:
\`\`\`
${resumeText}
\`\`\`

### OUTPUT
Devuelve ÚNICAMENTE el HTML completo desde \<!DOCTYPE html\> hasta \</html\>.
NO incluyas \`\`\`html, ni comentarios fuera del HTML, ni explicaciones.
Solo el código HTML puro.`

    const requestBody = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 8192,
            responseMimeType: 'text/plain'
        }
    }

    try {
        const data = await callGeminiWithRetry(`${GEMINI_FLASH_API_URL}?key=${getApiKey()}`, requestBody)
        const html = data.candidates?.[0]?.content?.parts?.[0]?.text || ''

        // Clean markdown code blocks if present
        return html.replace(/```html/gi, '').replace(/```/g, '').trim()
    } catch (error) {
        console.error('Error in layout generation:', error)
        throw error
    }
}

/**
 * Generates 3 different HTML layouts in parallel, each with a different theme
 * Returns an array of GeneratedLayout objects for user selection
 * Supports AI_ORIGINAL slots (null themes) that generate fully original designs
 */
export async function generateMultipleLayouts(
    resumeText: string,
    selectedThemeNames?: string[]
): Promise<GeneratedLayout[]> {
    const themes = selectThemesForGeneration(3, selectedThemeNames)

    const themeLabels = themes.map(t => t ? t.displayName : '✨ Original IA')
    console.log(`🎨 Generating 3 layouts: ${themeLabels.join(', ')}`)

    // Generate all 3 in parallel for speed
    const results = await Promise.allSettled(
        themes.map(async (theme): Promise<GeneratedLayout> => {
            // AI Original: no predefined theme, Gemini invents from scratch
            if (theme === null) {
                return generateOriginalThemeLayout(resumeText)
            }

            // Predefined theme: use the standard layout generator
            try {
                const html = await generateLayout(resumeText, theme)
                return {
                    html,
                    themeName: theme.displayName,
                    themeColors: { primary: theme.colors.primary, accent: theme.colors.accent }
                }
            } catch (e) {
                console.error(`Failed to generate layout for ${theme.displayName}:`, e)
                const name = resumeText.split('\n')[0] || 'Curriculum Vitae'
                const fontImport = theme.fonts.heading.split(',')[0].replace(/'/g, '')
                return {
                    html: `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${name}</title>
    <link href="https://fonts.googleapis.com/css2?family=${fontImport}:wght@300;400;600;700&display=swap" rel="stylesheet">
    <style>${theme.cssStyles}</style>
</head>
<body>
    <h1>${name}</h1>
    <pre style="white-space: pre-wrap; line-height: 1.8; font-family: inherit;">${resumeText}</pre>
</body>
</html>`,
                    themeName: theme.displayName,
                    themeColors: { primary: theme.colors.primary, accent: theme.colors.accent }
                }
            }
        })
    )

    // Extract fulfilled results (all should succeed due to fallback)
    return results
        .filter((r): r is PromiseFulfilledResult<GeneratedLayout> => r.status === 'fulfilled')
        .map(r => r.value)
}

/**
 * Calls the Gemini API with the Auditor ATS Senior persona
 */
export async function analyzeWithGemini(
    resumeText: string,
    jobDescription: string,
    _geoTarget: GeoTarget, // Deprecated but kept for type compatibility if needed, or remove
    mode: AuditMode
): Promise<GeminiAuditResult> {
    const userPrompt = buildUserPrompt(resumeText, jobDescription, mode)

    const requestBody = {
        contents: [
            {
                role: 'user',
                parts: [
                    { text: SYSTEM_PROMPT },
                    { text: userPrompt }
                ]
            }
        ],
        generationConfig: {
            temperature: 0.7,
            topP: 0.95,
            topK: 40,
            maxOutputTokens: 8192,
            responseMimeType: 'application/json'
        },
        safetySettings: [
            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
        ]
    }

    try {
        const urlsToTry = [
            `${GEMINI_PRIMARY_API_URL}?key=${getApiKey()}`,
            `${GEMINI_BACKUP_API_URL}?key=${getApiKey()}`
        ]
        const data = await callGeminiWithRetry(urlsToTry, requestBody)

        // Extract the text content from Gemini response
        const textContent = data.candidates?.[0]?.content?.parts?.[0]?.text

        if (!textContent) {
            throw new Error('No content in Gemini response')
        }

        // Parse the JSON response
        const result = JSON.parse(textContent) as GeminiAuditResult

        // Ensure all required fields exist with defaults
        return {
            score: result.score ?? 0,
            fPatternScore: result.fPatternScore ?? 0,
            parsingSafetyScore: result.parsingSafetyScore ?? 0,
            impactScore: result.impactScore ?? 0,
            xyzComplianceScore: result.xyzComplianceScore ?? 0,
            fPatternPass: result.fPatternPass ?? false,
            parsingIssues: result.parsingIssues ?? [],
            redFlags: result.redFlags ?? [],
            fatalErrors: result.fatalErrors ?? [],
            missingMetrics: result.missingMetrics ?? [],
            suggestions: result.suggestions ?? [],
            strengthHighlights: result.strengthHighlights ?? [],
            certificationGaps: result.certificationGaps ?? [],
            sectorFit: result.sectorFit ?? 'No detectado',
            summary: result.summary ?? [],
            optimizedCV: result.optimizedCV
        }
    } catch (error) {
        console.error('Error calling Gemini:', error)

        // Return a fallback error result
        return {
            score: 0,
            fPatternScore: 0,
            parsingSafetyScore: 0,
            impactScore: 0,
            xyzComplianceScore: 0,
            fPatternPass: false,
            parsingIssues: ['Error al conectar con Gemini AI'],
            redFlags: [],
            fatalErrors: [],
            missingMetrics: [],
            suggestions: [],
            strengthHighlights: [],
            certificationGaps: [],
            sectorFit: '',
            summary: [`Error: ${error instanceof Error ? error.message : 'Unknown error'}`],
            optimizedCV: ''
        }
    }
}

/**
 * Analyzes company logo/website images to extract a visual theme
 * Now supports up to 5 images for better context
 */
export async function analyzeCompanyAssets(imagesBase64: string[]): Promise<CVTheme> {
    if (imagesBase64.length === 0) return CV_THEMES[0]

    const prompt = `Actúa como un Diseñador de Identidad Visual Experto.
Analiza estas ${imagesBase64.length} imágenes (logos, capturas web) y extrae su ADN visual unificado para diseñar un CV corporativo.

NO inventes, observa las imágenes. Busca patrones comunes de color y tipografía.

Salida JSON estricta:
{
    "primary": "Código HEX del color dominante/corporativo",
    "secondary": "Código HEX de un color secundario o neutro oscuro",
    "accent": "Código HEX del color de acento/llamativo",
    "background": "Código HEX del fondo (usualmente blanco o muy claro #FAFAFA)",
    "fontHeading": "Nombre de fuente sans-serif parecida a la del logo (ej: Inter, Roboto, Montserrat)",
    "fontBody": "Nombre de fuente muy legible (ej: Open Sans, Lora)",
    "tone": "Descripción corta del estilo (ej: 'Minimalista y tecnológico', 'Corporativo y serio', 'Creativo y colorido')"
}`

    // Prepare image parts
    const imageParts = imagesBase64.map(base64 => ({
        inline_data: {
            mime_type: 'image/jpeg',
            data: base64
        }
    }))

    const requestBody = {
        contents: [
            {
                role: 'user',
                parts: [
                    { text: prompt },
                    ...imageParts
                ]
            }
        ],
        generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 1024,
            responseMimeType: 'application/json'
        }
    }

    try {
        const data = await callGeminiWithRetry(`${GEMINI_FLASH_API_URL}?key=${getApiKey()}`, requestBody)
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text
        if (!text) throw new Error('No Analysis result')

        const style = JSON.parse(text)

        return {
            name: 'custom-brand-match',
            displayName: `Brand Match: ${style.tone}`,
            colors: {
                primary: style.primary,
                secondary: style.secondary,
                accent: style.accent,
                background: style.background || '#FFFFFF',
                text: '#1A202C'
            },
            fonts: {
                heading: `${style.fontHeading}, sans-serif`,
                body: `${style.fontBody}, sans-serif`
            },
            imagePrompt: `A professional CV matching this corporate identity: ${style.tone}. Primary color ${style.primary}.`,
            cssStyles: `
                body { font-family: '${style.fontBody}', sans-serif; background: ${style.background || '#FFFFFF'}; color: #1A202C; max-width: 800px; margin: 0 auto; padding: 40px; line-height: 1.5; font-size: 11pt; }
                h1 { color: ${style.primary}; font-family: '${style.fontHeading}', sans-serif; font-size: 26pt; font-weight: 700; margin-bottom: 5px; text-transform: uppercase; letter-spacing: -0.5px; }
                h2 { color: ${style.primary}; font-family: '${style.fontHeading}', sans-serif; font-size: 14pt; font-weight: 700; border-bottom: 2px solid ${style.accent}; padding-bottom: 5px; margin-top: 25px; margin-bottom: 15px; text-transform: uppercase; }
                .contact { color: ${style.secondary}; font-size: 10pt; margin-bottom: 20px; }
                .job-title { font-weight: 700; color: #000; font-size: 12pt; }
                .company { font-weight: 600; color: ${style.secondary}; }
                .date { float: right; color: ${style.secondary}; font-weight: 500; }
                ul { padding-left: 20px; margin-top: 5px; }
                li { margin-bottom: 5px; }
                .skills strong { color: ${style.primary}; }
            `
        }
    } catch (e) {
        console.error('Brand analysis failed, falling back:', e)
        return CV_THEMES[0]
    }
}

/**
 * Gets company context from Gemini's internal knowledge
 */
export async function getCompanyContext(companyName: string): Promise<string> {
    const prompt = `Analiza la empresa "${companyName}".
Resumen en 3 líneas:
1. Qué hacen.
2. Cuál es su cultura/valores (innovación, seguridad, rapidez, etc.).
3. Qué buscan en sus ingenieros (perfección técnica, velocidad, creatividad).

Si no conoces la empresa, di "Empresa desconocida, asumiendo cultura estándar de tecnología".`

    const requestBody = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7 }
    }

    try {
        const data = await callGeminiWithRetry(`${GEMINI_FLASH_API_URL}?key=${getApiKey()}`, requestBody)
        return data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    } catch (e) {
        return ''
    }
}

/**
 * Recommends a visual theme based on the job description essence
 */
export function recommendTheme(jobDescription: string): CVTheme {
    const jd = jobDescription.toLowerCase()

    // 1. SILICON PRECISION (Startups, Tech, Dev, FAANG)
    if (
        jd.includes('startup') ||
        jd.includes('tech') ||
        jd.includes('developer') ||
        jd.includes('software') ||
        jd.includes('fullstack') ||
        jd.includes('backend') ||
        jd.includes('frontend') ||
        jd.includes('data') ||
        jd.includes('ai')
    ) {
        return CV_THEMES.find(t => t.name === 'silicon-precision') || CV_THEMES[2]
    }

    // 2. NORDIC LAGOM (Design, Product, Lifestyle, Modern Corp)
    if (
        jd.includes('design') ||
        jd.includes('product') ||
        jd.includes('marketing') ||
        jd.includes('creative') ||
        jd.includes('ux') ||
        jd.includes('ui') ||
        jd.includes('fashion') ||
        jd.includes('media')
    ) {
        return CV_THEMES.find(t => t.name === 'nordic-lagom') || CV_THEMES[1]
    }

    // 3. EURO-TECH STANDARD (Default / Corporate / Bank / Consulting)
    return CV_THEMES.find(t => t.name === 'euro-tech-standard') || CV_THEMES[0]
}

/**
 * Generates a tailored CV based on a Master Profile and a Job Description
 * Now also returns a recommended visual theme
 * Includes Company Branding logic
 */
export async function generateTailoredCV(
    masterProfileText: string,
    jobDescription: string,
    companyName?: string,
    companyAssetsImages?: string[]
): Promise<{ cvText: string; recommendedTheme: CVTheme }> {
    let recommendedTheme: CVTheme

    // 1. Theme Logic
    if (companyAssetsImages && companyAssetsImages.length > 0) {
        // User provided brand assets -> Analyze them
        recommendedTheme = await analyzeCompanyAssets(companyAssetsImages)
    } else {
        // Fallback to text-based recommendation
        recommendedTheme = recommendTheme(jobDescription)
    }

    // 1.5 Company Context (Auto-Search)
    let companyContext = ''
    if (companyName) {
        companyContext = await getCompanyContext(companyName)
    }

    // 2. Logic to generate text
    const prompt = `### ROL
Eres un Redactor de CVs Experto en "Tailoring" (Personalización Estratégica) especializado en Ingeniería Industrial.

### MISIÓN
Escribir un CV de alto impacto específicamente adaptado para el puesto descrito, utilizando ÚNICAMENTE la información verídica del "Perfil Maestro" del candidato. El resultado debe pasar los filtros ATS y captar la atención del reclutador en 6 segundos.

### CULTURA DE LA EMPRESA DETECTADA
El sistema ha detectado que esta oferta encaja con el estilo visual: "${recommendedTheme.displayName}".
${companyContext ? `\n### INFORMACIÓN DE LA EMPRESA (${companyName})\n${companyContext}\n\nUsa esta información para alinear tus palabras clave y tono con sus valores.` : ''}
Asegúrate de que el **tono de redacción** coincida con esa cultura (ej: si es "Silicon Precision", sé muy técnico y directo. Si es "Euro-Tech", sé más formal).

### INPUTS
1. **PERFIL MAESTRO (Base de datos de experiencia del candidato):**
\`\`\`
${masterProfileText}
\`\`\`

2. **DESCRIPCIÓN DEL PUESTO (El Objetivo):**
\`\`\`
${jobDescription}
\`\`\`

### INSTRUCCIONES DE REDACCIÓN
1. **Filtrado Inteligente:** Selecciona SOLO la experiencia, habilidades y logros del Perfil Maestro que sean relevantes para este puesto. Descarta información irrelevante.
2. **Matching de Palabras Clave:** Reescribe los bullet points para que coincidan con la terminología exacta de la oferta. Usa SIEMPRE abreviatura + término completo: "Control Estadístico de Procesos (SPC)", "Lean Manufacturing (5S, Kaizen)".
3. **Fórmula XYZ en CADA bullet:** Cada viñeta de experiencia DEBE seguir: "Logré [X] medido por [Y] haciendo [Z]". Sin excepciones.
4. **Estructura OBLIGATORIA:**
   - **Encabezado:** Nombre completo + email + teléfono + LinkedIn + ciudad.
   - **Resumen Profesional:** 3-4 líneas con años de experiencia, especialización, certificaciones clave y el valor principal que aportas a ESTA empresa.
   - **Habilidades Técnicas:** Agrupadas por categoría (Metodologías | Software | Competencias). Con abreviatura + término completo.
   - **Experiencia Laboral:** Cronológico inverso. 3-5 bullets por posición en Fórmula XYZ.
   - **Educación:** Título, universidad, año.
   - **Certificaciones:** Si existen en el perfil.
   - **Idiomas:** Con nivel MCER (B2, C1, nativo).
5. **Verbos de Acción:** Optimicé, Reduje, Implementé, Lideré, Diseñé, Automaticé, Simplifiqué, Estandaricé, Diagnostiqué.
6. **Formato:** Markdown limpio, listo para copiar/pegar.

### STRICT RULES
- NO INVENTES EXPERIENCIA. Si el perfil maestro no justifica una habilidad requerida, NO la pongas.
- Mantén el CV en **1 MÁXIMO 2 PÁGINAS**.
- Donde falten métricas, usa marcadores: [DATO FALTANTE: Insertar % de mejora].
- NUNCA uses "Objetivo Profesional". Siempre "Resumen Profesional" con valor cuantificado.

Genera el CV completo en Markdown.`

    const requestBody = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 8192,
            responseMimeType: 'text/plain'
        }
    }

    try {
        const urlsToTry = [
            `${GEMINI_PRIMARY_API_URL}?key=${getApiKey()}`,
            `${GEMINI_BACKUP_API_URL}?key=${getApiKey()}`
        ]
        const data = await callGeminiWithRetry(urlsToTry, requestBody)
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''

        return { cvText: text, recommendedTheme }
    } catch (error) {
        console.error('Error generating tailored CV:', error)
        throw error
    }
}
