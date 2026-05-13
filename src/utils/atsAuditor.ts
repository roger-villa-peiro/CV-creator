/**
 * ATS Auditor Engine
 * Implements the "Auditor ATS Senior" persona logic.
 * Based on "Playbook de Optimización de CV 2025-2026"
 * Updated with "CV mejorador" NotebookLM research (40 sources)
 */

// --- Types ---
export interface AuditResult {
    score: number
    fPatternScore: number
    parsingSafetyScore: number
    impactScore: number
    xyzComplianceScore: number
    fPatternPass: boolean
    parsingIssues: string[]
    redFlags: string[]
    fatalErrors: string[]
    missingMetrics: MissingMetric[]
    suggestions: Suggestion[]
    summary: string[]
}

export interface MissingMetric {
    original: string
    question: string
}

export interface Suggestion {
    original: string
    replacement: string
    reason: string
}

export type GeoTarget = 'usa' | 'europe' | 'latam'
export type AuditMode = 'audit' | 'optimize'

// --- Constants ---

/**
 * Power Verbs organized by competency area
 * Updated with industrial engineering-specific verbs from research
 */
export const POWER_VERBS: Record<string, string[]> = {
    leadership: [
        'Dirigí', 'Encabecé', 'Orquesté', 'Transformé', 'Mentoricé', 'Consolidé',
        'Ejecuté', 'Supervisé', 'Coordiné', 'Delegué', 'Lideré', 'Gestioné',
        'Formé', 'Capacité', 'Piloté'
    ],
    efficiency: [
        'Automaticé', 'Simplifiqué', 'Optimicé', 'Reduje', 'Agilicé', 'Centralicé',
        'Aceleré', 'Eliminé', 'Estandaricé', 'Modernizé', 'Racionalicé',
        'Streamlined', 'Minimicé'
    ],
    growth: [
        'Generé', 'Expandí', 'Maximicé', 'Capitalicé', 'Triplicé', 'Aumenté',
        'Dupliqué', 'Escalé', 'Incrementé', 'Potencié', 'Amplié'
    ],
    innovation: [
        'Conceptualicé', 'Diseñé', 'Lancé', 'Instituí', 'Prototipé', 'Ideé',
        'Revitalicé', 'Pionero', 'Implementé', 'Desarrollé', 'Integré',
        'Configuré', 'Migré'
    ],
    analysis: [
        'Analicé', 'Diagnostiqué', 'Evalué', 'Investigé', 'Identifiqué',
        'Resolví', 'Detecté', 'Mapeé', 'Modelé', 'Validé', 'Correlacioné',
        'Audité', 'Cuantifiqué'
    ]
}

/**
 * Weak words — passive or task-based phrasing that should be replaced
 */
export const WEAK_WORDS = [
    'responsable de',
    'encargado de',
    'trabajé en',
    'ayudé a',
    'participé en',
    'colaboré en',
    'formé parte de',
    'me dediqué a',
    'realicé tareas de',
    'era responsable de',
    'hice tareas de',
    'involved in',
    'was responsible for',
    'busco un puesto',
    'deseo contribuir',
    'busco una oportunidad',
    'me gustaría trabajar',
    'aspiro a',
    'trabajé como'
]

/**
 * Clichés — empty buzzwords that add no value
 */
export const CLICHES = [
    'proactivo',
    'proactiva',
    'apasionado',
    'apasionada',
    'orientado a resultados',
    'orientada a resultados',
    'team player',
    'jugador de equipo',
    'trabajador',
    'trabajadora',
    'hard worker',
    'detail-oriented',
    'orientado al detalle',
    'orientada al detalle',
    'pensador fuera de la caja',
    'outside the box',
    'proven track record',
    'historial probado',
    'dinámico',
    'dinámica',
    'creativo',
    'creativa',
    'multitasking',
    'work under pressure',
    'trabajo bajo presión',
    'excelentes habilidades de comunicación',
    'excellent communication skills',
    'innovador',
    'innovadora',
    'sinergia',
    'pensamiento estratégico',
    'go-getter',
    'self-starter',
    'autodidacta',
    'gran capacidad de adaptación',
    'rápido aprendizaje',
    'alto rendimiento'
]

// Parsing issues patterns
export const PARSING_DANGER_PATTERNS = [
    { pattern: /\|[\s\S]*?\|/g, issue: 'Detectada estructura tipo tabla (columnas separadas por |) — los ATS no las leen bien' },
    { pattern: /█|▓|▒|░|■|□|●|○/g, issue: 'Detectados gráficos/iconos que rompen el parsing ATS' },
    { pattern: /★|☆|⭐/g, issue: 'Detectados ratings con estrellas — usar porcentajes o nivel textual' },
    { pattern: /(\d+\/\d+|\d+%?\s*\|\s*)/g, issue: 'Detectadas barras de habilidad — describir nivel textualmente' }
]

// --- Core Analysis Functions ---

/**
 * Analyzes resume text for F-Pattern compliance
 * Checks if critical info is in the "6-second scan zone" (first 5 lines)
 */
export function analyzeFPattern(text: string): { score: number; pass: boolean; issues: string[] } {
    const lines = text.split('\n').filter(l => l.trim())
    const issues: string[] = []
    let score = 100

    if (lines.length < 3) {
        return { score: 0, pass: false, issues: ['CV demasiado corto para un análisis adecuado'] }
    }

    // Check first 5 lines for critical info
    const firstSection = lines.slice(0, 5).join(' ').toLowerCase()

    // Check for name (typically first line with capitalization)
    const firstLine = lines[0]?.trim() || ''
    if (!firstLine || firstLine.toLowerCase() === firstLine) {
        issues.push('La primera línea debe ser tu NOMBRE en mayúscula/title case')
        score -= 15
    }

    // Check for contact info early
    const topLines = lines.slice(0, 5).join(' ')
    const hasEmail = /[\w.-]+@[\w.-]+\.\w+/.test(topLines)
    const hasPhone = /[\d\s\-().+]{10,}/.test(topLines)
    const hasLinkedIn = /linkedin\.com/i.test(topLines)

    if (!hasEmail) {
        issues.push('Email no encontrado en la zona superior')
        score -= 10
    }
    if (!hasPhone) {
        issues.push('Teléfono no encontrado en la zona superior')
        score -= 5
    }
    if (!hasLinkedIn) {
        issues.push('LinkedIn no detectado en contacto — muy recomendable incluirlo')
        score -= 5
    }

    // Check for dates (experience section visibility)
    const hasRecentDates = /202[0-6]|present|actual|actualidad/i.test(firstSection)
    if (!hasRecentDates) {
        issues.push('Fechas/posiciones recientes no visibles en la zona superior')
        score -= 15
    }

    // Check for professional summary/title
    const topTen = lines.slice(0, 10).join(' ').toLowerCase()
    const hasSummary = /resumen|perfil profesional|summary|professional summary|sobre mí|acerca de/i.test(topTen)
    if (!hasSummary) {
        issues.push('Resumen Profesional no detectado — es la sección más importante')
        score -= 10
    }

    return {
        score: Math.max(0, score),
        pass: score >= 70,
        issues
    }
}

/**
 * Checks for ATS parsing safety issues
 */
export function checkParsingSafety(text: string): { score: number; issues: string[] } {
    const issues: string[] = []
    let score = 100

    // Check for dangerous patterns
    for (const { pattern, issue } of PARSING_DANGER_PATTERNS) {
        if (pattern.test(text)) {
            issues.push(issue)
            score -= 15
        }
        pattern.lastIndex = 0 // Reset regex
    }

    // Check for multi-column hints
    const lines = text.split('\n')
    const tabCount = lines.filter(l => l.includes('\t\t') || /\s{4,}\S+\s{4,}\S+/.test(l)).length
    if (tabCount > 2) {
        issues.push('Detectado posible layout multi-columna (espaciado excesivo) — usar columna única')
        score -= 20
    }

    // Check for special characters that might break parsing
    const specialChars = text.match(/[→←↑↓►◄▲▼•◦‣⁃◘○◙]/g)
    if (specialChars && specialChars.length > 5) {
        issues.push('Exceso de caracteres especiales/bullets — usar guiones estándar (• o -)')
        score -= 10
    }

    return {
        score: Math.max(0, score),
        issues
    }
}

/**
 * Analyzes impact metrics density
 */
export function analyzeImpact(text: string): {
    score: number
    metricCount: number
    missingMetrics: MissingMetric[]
} {
    const missingMetrics: MissingMetric[] = []

    // Count metrics
    const dollarMatches = text.match(/\$[\d,]+[KMB]?|\d+[\.,]?\d*\s*(USD|EUR|€|\$)/gi) || []
    const percentMatches = text.match(/\d+[\.,]?\d*\s*%/g) || []
    const numberMatches = text.match(/\d+\s*(usuarios?|clientes?|proyectos?|equipos?|personas?|unidades?|productos?|líneas?|plantas?|máquinas?|procesos?|proveedores?|operarios?)/gi) || []
    const timeMatches = text.match(/\d+\s*(horas?|días?|semanas?|meses?|minutos?)/gi) || []

    const totalMetrics = dollarMatches.length + percentMatches.length + numberMatches.length + timeMatches.length

    // Find bullet points lacking metrics
    const bullets = text.split('\n').filter(l =>
        l.trim().match(/^[-•*]\s/) || l.trim().match(/^[•◦‣⁃]\s/)
    )

    for (const bullet of bullets) {
        const hasMetric = /\d+/.test(bullet) || /\$|€|%/.test(bullet)
        const hasWeakWord = WEAK_WORDS.some(w => bullet.toLowerCase().includes(w))

        if (!hasMetric && hasWeakWord) {
            const cleanBullet = bullet.replace(/^[-•*◦‣⁃]\s*/, '').trim()
            if (cleanBullet.length > 10) {
                missingMetrics.push({
                    original: cleanBullet,
                    question: `"${cleanBullet.substring(0, 60)}..." → ¿Cuánto ahorraste ($)? ¿Qué % mejoró? ¿Cuántas personas/unidades?`
                })
            }
        }
    }

    // Score based on metric density
    const wordCount = text.split(/\s+/).length
    const idealMetrics = Math.floor(wordCount / 50)
    const metricRatio = idealMetrics > 0 ? Math.min(totalMetrics / idealMetrics, 1) : 0.5

    return {
        score: Math.round(metricRatio * 100),
        metricCount: totalMetrics,
        missingMetrics: missingMetrics.slice(0, 5)
    }
}

/**
 * Checks XYZ Formula compliance on bullet points
 * Pattern: "Logré [X = resultado] medido por [Y = métrica] haciendo [Z = acción/herramienta]"
 * A XYZ-compliant bullet has: action verb + quantified result + method/tool
 */
export function checkXYZCompliance(text: string): { score: number; compliantCount: number; totalBullets: number } {
    const bullets = text.split('\n').filter(l =>
        l.trim().match(/^[-•*]\s/) || l.trim().match(/^[•◦‣⁃]\s/)
    )

    if (bullets.length === 0) return { score: 0, compliantCount: 0, totalBullets: 0 }

    const allVerbs = Object.values(POWER_VERBS).flat()
    let compliantCount = 0

    for (const bullet of bullets) {
        const lower = bullet.toLowerCase()

        // Check 3 components of XYZ:
        // 1. Starts with a power verb
        const hasVerb = allVerbs.some(v => lower.includes(v.toLowerCase()))
        // 2. Contains a quantified metric (number, %, $)
        const hasMetric = /\d+\s*%|\$[\d,]+|\d+[\.,]\d+|\d+\s*(personas?|unidades?|proyectos?|horas?|días?)/i.test(bullet)
        // 3. Contains a method/tool/methodology reference
        const hasTool = /mediante|a través de|usando|implementando|aplicando|con\s+\w+|utilizando|through|by\s+\w+|lean|six sigma|kaizen|spc|fmea|autocad|solidworks|minitab|sap|python|matlab|power bi/i.test(bullet)

        if (hasVerb && hasMetric && hasTool) {
            compliantCount++
        } else if (hasVerb && hasMetric) {
            // Partially compliant (has verb + metric but no tool). Count as 0.5
            compliantCount += 0.5
        }
    }

    const score = Math.round((compliantCount / bullets.length) * 100)

    return {
        score: Math.min(100, score),
        compliantCount: Math.round(compliantCount),
        totalBullets: bullets.length
    }
}

/**
 * Detects fatal errors that cause immediate rejection
 * Based on the 7 fatal errors from the CV mejorador research
 */
export function detectFatalErrors(text: string): string[] {
    const fatalErrors: string[] = []
    const lowerText = text.toLowerCase()

    // 1. Software listed without context
    const softwareList = /(?:autocad|solidworks|catia|minitab|matlab|python|sap|power bi|arena|microsoft project|excel|word|powerpoint)/gi
    const softwareMatches = text.match(softwareList) || []
    if (softwareMatches.length >= 3) {
        // Check if they appear in a comma-separated list without context verbs
        const softwareSection = text.split('\n').filter(l => {
            const matchCount = (l.match(softwareList) || []).length
            softwareList.lastIndex = 0
            return matchCount >= 3
        })
        for (const line of softwareSection) {
            const hasContextVerb = /utilicé|usando|mediante|implementé|diseñé|configuré|analicé|desarrollé/i.test(line)
            if (!hasContextVerb && line.length < 200) {
                fatalErrors.push('Software listado sin contexto de uso: muestra CÓMO usaste cada herramienta con resultados')
                break
            }
        }
    }

    // 2. Generic "Objective" instead of "Professional Summary"
    if (/objetivo\s*(profesional|laboral|de\s*carrera)?/i.test(lowerText) &&
        !/resumen\s*profesional|perfil\s*profesional|professional\s*summary/i.test(lowerText)) {
        fatalErrors.push('"Objetivo Profesional" es obsoleto → usar "Resumen Profesional" de 3-4 líneas con valor cuantificado')
    }

    // 3. Vague statements without quantification (check density)
    const bullets = text.split('\n').filter(l => l.trim().match(/^[-•*]\s/))
    const vagueCount = bullets.filter(b => {
        const hasNumber = /\d+/.test(b)
        const hasVague = /mejoré|gestioné|trabajé|participé|colaboré|ayudé/i.test(b) && !hasNumber
        return hasVague
    }).length
    if (vagueCount >= 3) {
        fatalErrors.push(`${vagueCount} afirmaciones vagas sin cuantificar detectadas — cada logro necesita métricas ($, %, tiempo)`)
    }

    // 4. Photos or visual elements mentioned
    if (/\[foto\]|\[imagen\]|\[photo\]|headshot/i.test(lowerText)) {
        fatalErrors.push('Foto detectada en el CV — eliminarla para mercado USA/UK. Solo incluir si se solicita expresamente')
    }

    // 5. Spelling errors (basic check for common Spanish typos)
    const commonTypos = /ingeneria|ingeniria|inginería|curricullum|curriculun|reponsable|reponsabilidad/i
    if (commonTypos.test(text)) {
        fatalErrors.push('Errores ortográficos detectados — la precisión es señal de calidad para ingeniería')
    }

    // 7. Length check (approximate)
    const wordCount = text.split(/\s+/).length
    if (wordCount > 1200) {
        fatalErrors.push('CV probablemente excede 2 páginas — máximo recomendado: 1 página (junior) o 2 páginas (senior)')
    }

    return fatalErrors
}

/**
 * Detects clichés and weak words
 */
export function detectRedFlags(text: string): string[] {
    const redFlags: string[] = []
    const lowerText = text.toLowerCase()

    // Check for clichés
    for (const cliche of CLICHES) {
        if (lowerText.includes(cliche.toLowerCase())) {
            redFlags.push(`Cliché detectado: "${cliche}" — reemplazar con evidencia concreta y cuantificada`)
        }
    }

    // Check for weak verbs at start of bullets
    const bullets = text.split('\n').filter(l => l.trim().match(/^[-•*]\s/))
    for (const bullet of bullets) {
        for (const weak of WEAK_WORDS) {
            if (bullet.toLowerCase().includes(weak)) {
                redFlags.push(`Frase débil: "${weak}" — usar verbo de acción potente + resultado (Fórmula XYZ)`)
                break
            }
        }
    }

    // Check for passive voice patterns
    const passivePatterns = /fue (realizado|hecho|completado|desarrollado)|se (realizó|hizo|completó|desarrolló)/gi
    if (passivePatterns.test(text)) {
        redFlags.push('Voz pasiva detectada — usar voz activa: "Optimicé X", no "X fue optimizado"')
    }

    // Check for ATS abbreviation compliance
    const abbreviations = /\b(SPC|FMEA|TQM|TPM|DMAIC|KPI|OEE|VSM|PDCA)\b/g
    const abbrMatches = text.match(abbreviations) || []
    for (const abbr of new Set(abbrMatches)) {
        const fullTermNearby = new RegExp(`${abbr}\\s*\\(|\\(\\s*${abbr}\\s*\\)`, 'i')
        if (!fullTermNearby.test(text)) {
            redFlags.push(`Abreviatura "${abbr}" sin término completo — usar: "Término Completo (${abbr})" para máximo match ATS`)
        }
    }

    return [...new Set(redFlags)].slice(0, 10) // Unique, max 10
}

/**
 * Generates suggestions for improvement
 */
export function generateSuggestions(text: string): Suggestion[] {
    const suggestions: Suggestion[] = []
    const bullets = text.split('\n').filter(l => l.trim().match(/^[-•*]\s/))

    for (const bullet of bullets) {
        const cleanBullet = bullet.replace(/^[-•*]\s*/, '').trim()

        // Check for weak openings
        for (const weak of WEAK_WORDS) {
            if (cleanBullet.toLowerCase().startsWith(weak)) {
                // Suggest a power verb replacement
                const category = Object.keys(POWER_VERBS)[Math.floor(Math.random() * Object.keys(POWER_VERBS).length)]
                const verbs = POWER_VERBS[category]
                const suggestedVerb = verbs[Math.floor(Math.random() * verbs.length)]

                suggestions.push({
                    original: cleanBullet.substring(0, 70) + (cleanBullet.length > 70 ? '...' : ''),
                    replacement: `${suggestedVerb} [RESULTADO] en [MÉTRICA %/$] mediante [HERRAMIENTA/MÉTODO]`,
                    reason: `Reemplazar "${weak}" con Fórmula XYZ: Verbo + Resultado + Métrica + Método`
                })
                break
            }
        }
    }

    return suggestions.slice(0, 6)
}

/**
 * Main audit function — performs all local pre-screening checks
 * Scoring weights: F-Pattern 20%, ATS Safety 25%, Impact 30%, XYZ 15%, Red Flags 10%
 */
export function auditResume(
    resumeText: string,
    _jobDescription: string = '',
    _geoTarget: GeoTarget = 'europe'
): AuditResult {
    if (!resumeText.trim()) {
        return {
            score: 0,
            fPatternScore: 0,
            parsingSafetyScore: 0,
            impactScore: 0,
            xyzComplianceScore: 0,
            fPatternPass: false,
            parsingIssues: ['No resume text provided'],
            redFlags: [],
            fatalErrors: [],
            missingMetrics: [],
            suggestions: [],
            summary: ['No se proporcionó texto de CV para analizar']
        }
    }

    // Run all analyses
    const fPattern = analyzeFPattern(resumeText)
    const parsingSafety = checkParsingSafety(resumeText)
    const impact = analyzeImpact(resumeText)
    const xyzCheck = checkXYZCompliance(resumeText)
    const redFlags = detectRedFlags(resumeText)
    const fatalErrors = detectFatalErrors(resumeText)
    const suggestions = generateSuggestions(resumeText)

    // Calculate overall score (calibrated weights from research)
    // F-Pattern: 20%, ATS Safety: 25%, Impact: 30%, XYZ: 15%, Red Flags: 10%
    const redFlagPenalty = Math.max(0, 100 - redFlags.length * 6)

    const overallScore = Math.round(
        fPattern.score * 0.20 +
        parsingSafety.score * 0.25 +
        impact.score * 0.30 +
        xyzCheck.score * 0.15 +
        redFlagPenalty * 0.10
    )

    // Apply fatal error penalty (cap score at 50 if fatal errors exist)
    const finalScore = fatalErrors.length > 0
        ? Math.min(overallScore, 50)
        : overallScore

    // Generate calibrated summary
    const summary: string[] = []
    if (finalScore >= 85) {
        summary.push('CV bien optimizado. Listo para enviar con ajustes menores.')
    } else if (finalScore >= 70) {
        summary.push('CV aceptable con margen de mejora concreto.')
    } else if (finalScore >= 50) {
        summary.push('CV necesita optimización significativa antes de enviar.')
    } else {
        summary.push('CV requiere reescritura profunda. No enviar en estado actual.')
    }

    if (impact.metricCount < 3) {
        summary.push(`Solo ${impact.metricCount} métricas detectadas. Objetivo: mínimo 1 por cada logro mencionado.`)
    }

    if (xyzCheck.totalBullets > 0 && xyzCheck.score < 50) {
        summary.push(`Solo ${xyzCheck.compliantCount}/${xyzCheck.totalBullets} viñetas siguen la Fórmula XYZ. Objetivo: >80%.`)
    }

    if (fatalErrors.length > 0) {
        summary.push(`⚠️ ${fatalErrors.length} error(es) fatal(es) detectado(s). Resolver antes de enviar.`)
    }

    return {
        score: Math.max(0, Math.min(100, finalScore)),
        fPatternScore: fPattern.score,
        parsingSafetyScore: parsingSafety.score,
        impactScore: impact.score,
        xyzComplianceScore: xyzCheck.score,
        fPatternPass: fPattern.pass,
        parsingIssues: [...fPattern.issues, ...parsingSafety.issues],
        redFlags,
        fatalErrors,
        missingMetrics: impact.missingMetrics,
        suggestions,
        summary
    }
}
