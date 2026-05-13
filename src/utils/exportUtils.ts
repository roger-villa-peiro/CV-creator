/**
 * Resume Export Utilities
 * Generates clean, ATS-friendly output formats
 */

import type { GeminiAuditResult } from './geminiService'

/**
 * Generates a clean, single-column Markdown resume
 */
export function generateMarkdownResume(
    resumeText: string,
    auditResult: GeminiAuditResult
): string {
    const lines = resumeText.split('\n')
    let markdown = ''

    // Header comment
    markdown += `<!-- Resume optimizado con ATS Auditor -->\n`
    markdown += `<!-- Score: ${auditResult.score}/100 -->\n\n`

    // Process each line
    for (const line of lines) {
        const trimmed = line.trim()

        // Skip empty lines but preserve some spacing
        if (!trimmed) {
            markdown += '\n'
            continue
        }

        // Detect section headers (ALL CAPS)
        if (trimmed === trimmed.toUpperCase() && trimmed.length > 3 && /^[A-ZÁÉÍÓÚÑ\s]+$/.test(trimmed)) {
            markdown += `\n## ${trimmed}\n\n`
            continue
        }

        // Detect bullet points
        if (trimmed.match(/^[-•*]\s/)) {
            const bulletContent = trimmed.replace(/^[-•*]\s*/, '')
            markdown += `- ${bulletContent}\n`
            continue
        }

        // Regular text
        markdown += `${trimmed}\n`
    }

    return markdown
}

/**
 * Generates an audit report in Markdown format
 */
export function generateAuditReport(
    auditResult: GeminiAuditResult,
    geoTarget: string
): string {
    let report = `# Reporte de Auditoría ATS\n\n`

    // Score section
    report += `## 📊 Puntuación General: ${auditResult.score}/100\n\n`

    report += `| Métrica | Puntuación |\n`
    report += `|---------|------------|\n`
    report += `| F-Pattern (6s) | ${auditResult.fPatternScore}/100 ${auditResult.fPatternPass ? '✅' : '❌'} |\n`
    report += `| Seguridad ATS | ${auditResult.parsingSafetyScore}/100 |\n`
    report += `| Impacto (Métricas) | ${auditResult.impactScore}/100 |\n`
    report += `| Fórmula XYZ | ${auditResult.xyzComplianceScore}/100 |\n\n`

    // Sector Fit
    if (auditResult.sectorFit) {
        report += `## 🏭 Sector Detectado\n\n`
        report += `> ${auditResult.sectorFit}\n\n`
    }

    // Fatal Errors (first, most critical)
    if (auditResult.fatalErrors && auditResult.fatalErrors.length > 0) {
        report += `## 🚨 Errores Fatales (Resolver Primero)\n\n`
        for (const error of auditResult.fatalErrors) {
            report += `- 🔴 ${error}\n`
        }
        report += '\n'
    }

    // Strengths (positive feedback)
    if (auditResult.strengthHighlights && auditResult.strengthHighlights.length > 0) {
        report += `## ✅ Fortalezas Detectadas\n\n`
        for (const strength of auditResult.strengthHighlights) {
            report += `- 💪 ${strength}\n`
        }
        report += '\n'
    }

    // Summary
    if (auditResult.summary.length > 0) {
        report += `## 📝 Diagnóstico Estratégico\n\n`
        for (const item of auditResult.summary) {
            report += `> ${item}\n`
        }
        report += '\n'
    }

    // Red Flags
    if (auditResult.redFlags.length > 0) {
        report += `## 🚩 Red Flags Detectadas\n\n`
        for (const flag of auditResult.redFlags) {
            report += `- ❌ ${flag}\n`
        }
        report += '\n'
    }

    // Parsing Issues
    if (auditResult.parsingIssues.length > 0) {
        report += `## ⚠️ Problemas de Parsing ATS\n\n`
        for (const issue of auditResult.parsingIssues) {
            report += `- ${issue}\n`
        }
        report += '\n'
    }

    // Missing Metrics
    if (auditResult.missingMetrics.length > 0) {
        report += `## 📊 Métricas Faltantes (Preguntas para ti)\n\n`
        for (const metric of auditResult.missingMetrics) {
            report += `- **Original:** "${metric.original}"\n`
            report += `  - ❓ ${metric.question}\n`
        }
        report += '\n'
    }

    // Suggestions
    if (auditResult.suggestions.length > 0) {
        report += `## 💡 Transformaciones Sugeridas (Fórmula XYZ)\n\n`
        for (const suggestion of auditResult.suggestions) {
            report += `- ~~"${suggestion.original}"~~\n`
            report += `  - ✅ ${suggestion.replacement}\n`
            report += `  - *${suggestion.reason}*\n`
        }
        report += '\n'
    }

    // Certification Gaps
    if (auditResult.certificationGaps && auditResult.certificationGaps.length > 0) {
        report += `## 🎓 Certificaciones Recomendadas\n\n`
        for (const cert of auditResult.certificationGaps) {
            report += `- 📜 ${cert}\n`
        }
        report += '\n'
    }

    // Footer
    report += `---\n\n`
    report += `*Generado por ATS Auditor | Mercado: ${geoTarget.toUpperCase()} | Playbook 2025-2026*\n`

    return report
}

/**
 * Downloads content as a file
 */
export function downloadAsFile(
    content: string,
    filename: string,
    mimeType: string = 'text/plain'
): void {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
}

/**
 * Copies content to clipboard
 */
export async function copyToClipboard(content: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(content)
        return true
    } catch (err) {
        console.error('Failed to copy to clipboard:', err)
        return false
    }
}
