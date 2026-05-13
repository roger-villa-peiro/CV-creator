import './App.css'
import { useState, useRef, useEffect } from 'react'
import { type GeoTarget, type AuditMode } from './utils/atsAuditor'
import { analyzeWithGemini, generateLayout, generateMultipleLayouts, type GeminiAuditResult, type GeneratedLayout, generateTailoredCV, CV_THEMES, AI_ORIGINAL_THEME_ID, hasApiKey, setApiKey as storeApiKey, clearApiKey } from './utils/geminiService'
import { generateAuditReport, downloadAsFile, copyToClipboard } from './utils/exportUtils'
import { extractTextFromPDF, isPDFFile } from './utils/pdfService'
import { saveMasterProfile, getMasterProfile } from './utils/profileStorage'
import { Database, Settings, Key, ExternalLink } from 'lucide-react'

function App() {
  // State management
  const [resumeText, setResumeText] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [geoTarget] = useState<GeoTarget>('europe')
  const [mode, setMode] = useState<AuditMode>('optimize')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isGeneratingLayout, setIsGeneratingLayout] = useState(false)
  const [result, setResult] = useState<GeminiAuditResult | null>(null)
  const [layoutHtml, setLayoutHtml] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // PDF Upload & Visual CV Generator State
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [pdfText, setPdfText] = useState<string | null>(null)
  const [isExtractingPdf, setIsExtractingPdf] = useState(false)
  const [isGeneratingVisual, setIsGeneratingVisual] = useState(false)
  const [generatedLayouts, setGeneratedLayouts] = useState<GeneratedLayout[]>([])
  const [selectedLayoutIndex, setSelectedLayoutIndex] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Theme Picker State
  const [showThemePicker, setShowThemePicker] = useState(false)
  const [selectedThemeNames, setSelectedThemeNames] = useState<string[]>([])

  // Tailored CV State
  const [masterProfile, setMasterProfile] = useState('')
  const [showMasterProfile, setShowMasterProfile] = useState(false)


  const [isTailoredMode, setIsTailoredMode] = useState(false)
  const [isTailoring, setIsTailoring] = useState(false)

  // Brand Match State
  const [isBrandMatch, setIsBrandMatch] = useState(false)
  const [companyName, setCompanyName] = useState('')
  const [companyAssets, setCompanyAssets] = useState<string[]>([]) // Array of Base64 strings

  // Settings Modal State
  const [showSettings, setShowSettings] = useState(false)
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [apiKeyStatus, setApiKeyStatus] = useState<'unchecked' | 'valid' | 'missing'>('unchecked')

  // Load Master Profile on mount + check API key
  useEffect(() => {
    const saved = getMasterProfile()
    if (saved) {
      setMasterProfile(saved.content)
    }
    // Auto-open settings if no API key
    if (!hasApiKey()) {
      setApiKeyStatus('missing')
      setShowSettings(true)
    } else {
      setApiKeyStatus('valid')
    }
  }, [])

  const handleSaveApiKey = () => {
    if (!apiKeyInput.trim()) return
    storeApiKey(apiKeyInput)
    setApiKeyStatus('valid')
    setShowSettings(false)
    setApiKeyInput('')
  }

  const handleClearApiKey = () => {
    clearApiKey()
    setApiKeyStatus('missing')
    setApiKeyInput('')
  }

  /** Guard: if API key is missing, open settings and return true */
  const requireApiKey = (): boolean => {
    if (!hasApiKey()) {
      setApiKeyStatus('missing')
      setShowSettings(true)
      return false
    }
    return true
  }

  // Save Master Profile when changed
  const handleSaveMasterProfile = () => {
    saveMasterProfile(masterProfile)
    setShowMasterProfile(false)
    alert('✅ Perfil Maestro guardado correctamente. Ahora puedes generar CVs a medida.')
  }

  // Handle PDF file selection
  const handlePdfUpload = async (file: File) => {
    if (!isPDFFile(file)) {
      setError('Por favor sube un archivo PDF válido')
      return
    }

    setPdfFile(file)
    setIsExtractingPdf(true)
    setError(null)

    try {
      const text = await extractTextFromPDF(file)
      setPdfText(text)
      setResumeText(text) // Also populate the main textarea
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al extraer texto del PDF')
    } finally {
      setIsExtractingPdf(false)
    }
  }

  // Toggle theme selection (max 3)
  const toggleThemeSelection = (themeName: string) => {
    setSelectedThemeNames(prev => {
      if (prev.includes(themeName)) {
        return prev.filter(n => n !== themeName)
      }
      if (prev.length >= 3) return prev // Max 3
      return [...prev, themeName]
    })
  }

  // Generate 3 Visual CV designs in parallel
  const handleGenerateVisualCV = async () => {
    if (!requireApiKey()) return
    const textToUse = pdfText || resumeText
    if (!textToUse.trim()) {
      setError('Primero sube un PDF o pega el contenido de tu CV')
      return
    }

    setIsGeneratingVisual(true)
    setError(null)
    setGeneratedLayouts([])
    setSelectedLayoutIndex(0)

    try {
      // Pass selected themes if user picked any, otherwise random
      const themesToUse = selectedThemeNames.length === 3 ? selectedThemeNames : undefined
      const layouts = await generateMultipleLayouts(textToUse, themesToUse)
      setGeneratedLayouts(layouts)
    } catch (err) {
      if (err instanceof Error && err.message === 'API_KEY_MISSING') {
        setShowSettings(true)
        setApiKeyStatus('missing')
      } else {
        setError(err instanceof Error ? err.message : 'Error al generar CV visual')
      }
    } finally {
      setIsGeneratingVisual(false)
    }
  }



  // Handle Brand Asset Upload (Logo/Site)
  const handleBrandAssetUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    const newAssets: string[] = []
    const remainingSlots = 5 - companyAssets.length

    if (remainingSlots <= 0) {
      alert('Máximo 5 imágenes permitidas.')
      return
    }

    const filesToProcess = Array.from(files).slice(0, remainingSlots)

    let processedCount = 0
    filesToProcess.forEach(file => {
      const reader = new FileReader()
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          newAssets.push(reader.result)
        }
        processedCount++

        // When all are processed, update state
        if (processedCount === filesToProcess.length) {
          setCompanyAssets(prev => [...prev, ...newAssets])
        }
      }
      reader.readAsDataURL(file)
    })
  }

  const removeAsset = (index: number) => {
    setCompanyAssets(prev => prev.filter((_, i) => i !== index))
  }

  // Generate Tailored CV
  const handleGenerateTailoredCV = async () => {
    if (!requireApiKey()) return
    if (!masterProfile.trim()) {
      alert('⚠️ Primero debes configurar tu Perfil Maestro.')
      setShowMasterProfile(true)
      return
    }
    if (!jobDescription.trim()) {
      alert('⚠️ Debes pegar la descripción de la oferta de trabajo.')
      return
    }

    setIsTailoring(true)
    setError(null)
    setResult(null)

    try {
      const { cvText, recommendedTheme } = await generateTailoredCV(
        masterProfile,
        jobDescription,
        isBrandMatch ? companyName : undefined,
        isBrandMatch ? companyAssets.map(a => a.split(',')[1]) : undefined // Pass array of base64 data only
      )
      setResumeText(cvText)
      setMode('optimize') // Switch to optimize mode to show result

      // Create a fake result object to display the tailored CV
      setResult({
        score: 100,
        fPatternScore: 100,
        parsingSafetyScore: 100,
        impactScore: 100,
        xyzComplianceScore: 100,
        fPatternPass: true,
        parsingIssues: [],
        redFlags: [],
        fatalErrors: [],
        missingMetrics: [],
        strengthHighlights: [],
        certificationGaps: [],
        suggestions: [],
        sectorFit: '',
        summary: [
          '✅ CV generado a medida exitosamente basado en tu Perfil Maestro.',
          `🎨 Estilo Visual Recomendado: ${recommendedTheme.displayName} (basado en la cultura de la oferta).`
        ],
        optimizedCV: cvText
      })
    } catch (err) {
      if (err instanceof Error && err.message === 'API_KEY_MISSING') {
        setShowSettings(true)
        setApiKeyStatus('missing')
      } else {
        setError(err instanceof Error ? err.message : 'Error al generar CV a medida')
      }
    } finally {
      setIsTailoring(false)
    }
  }

  // Download selected layout as HTML
  const handleDownloadSelectedLayout = () => {
    if (generatedLayouts.length === 0) return
    const layout = generatedLayouts[selectedLayoutIndex]
    downloadAsFile(layout.html, `CV_${layout.themeName.replace(/\s+/g, '_')}.html`, 'text/html')
  }

  // AI-powered analysis using Gemini 2.5 Pro
  const handleAnalyze = async () => {
    if (!requireApiKey()) return
    if (!resumeText.trim()) return

    setIsAnalyzing(true)
    setError(null)
    setResult(null)
    setLayoutHtml(null)

    try {
      // Call Gemini AI with the Auditor ATS Senior persona
      const auditResult = await analyzeWithGemini(resumeText, jobDescription, geoTarget, mode)
      setResult(auditResult)
    } catch (err) {
      if (err instanceof Error && err.message === 'API_KEY_MISSING') {
        setShowSettings(true)
        setApiKeyStatus('missing')
      } else {
        setError(err instanceof Error ? err.message : 'Error al analizar el CV')
      }
    } finally {
      setIsAnalyzing(false)
    }
  }

  // Generate HTML Layout using Gemini 3 Flash
  const handleGenerateLayout = async () => {
    if (!requireApiKey()) return
    if (!result) return
    const textToFormat = result.optimizedCV || resumeText

    setIsGeneratingLayout(true)
    try {
      const html = await generateLayout(textToFormat)
      setLayoutHtml(html)
    } catch (err) {
      if (err instanceof Error && err.message === 'API_KEY_MISSING') {
        setShowSettings(true)
        setApiKeyStatus('missing')
      } else {
        setError(err instanceof Error ? err.message : 'Error al generar diseño')
      }
    } finally {
      setIsGeneratingLayout(false)
    }
  }

  return (
    <div className="app-container">
      {/* Master Profile Editor Modal */}
      {showMasterProfile && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-darker border border-accent rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="p-6 border-b border-gray-700 flex justify-between items-center">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Database className="text-accent" /> Editor de Perfil Maestro
              </h2>
              <button onClick={() => setShowMasterProfile(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="p-6 flex-1 overflow-auto">
              <div className="alert bg-blue-900/30 border border-blue-500/50 p-4 rounded mb-4">
                <p className="text-sm text-blue-200">
                  ℹ️ Este es tu repositorio central de experiencia. Pega aquí TODO tu historial: todos los proyectos, tecnologías, educación y logros de toda tu vida. La IA seleccionará solo lo relevante para cada oferta.
                </p>
              </div>
              <textarea
                className="w-full h-[400px] bg-black border border-gray-700 rounded p-4 text-gray-300 font-mono text-sm focus:border-accent outline-none"
                placeholder="Pega aquí tu CV completo, lista de proyectos, certificaciones..."
                value={masterProfile}
                onChange={(e) => setMasterProfile(e.target.value)}
              />
            </div>
            <div className="p-6 border-t border-gray-700 flex justify-end gap-3">
              <button
                onClick={() => setShowMasterProfile(false)}
                className="btn btn-secondary"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveMasterProfile}
                className="btn btn-primary"
              >
                💾 Guardar Perfil Maestro
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="settings-modal bg-darker border border-accent rounded-xl w-full max-w-lg shadow-2xl">
            <div className="p-6 border-b border-gray-700 flex justify-between items-center">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Key className="text-accent" /> API Key Settings
              </h2>
              {apiKeyStatus === 'valid' && (
                <button onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-white">✕</button>
              )}
            </div>
            <div className="p-6">
              {apiKeyStatus === 'missing' && (
                <div className="alert bg-amber-900/30 border border-amber-500/50 p-4 rounded mb-4">
                  <p className="text-sm text-amber-200">
                    ⚠️ No API key configured. You need a <strong>Google Gemini API Key</strong> to use the AI features.
                  </p>
                </div>
              )}
              <div className="mb-4">
                <label className="label text-sm text-gray-400 mb-2 block">Gemini API Key</label>
                <input
                  type="password"
                  className="w-full bg-black border border-gray-700 rounded p-3 text-gray-300 font-mono text-sm focus:border-accent outline-none"
                  placeholder="AIzaSy..."
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveApiKey()}
                />
              </div>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-accent hover:underline mb-6"
              >
                <ExternalLink size={14} /> Get your free API key from Google AI Studio
              </a>
              <div className="flex gap-3">
                <button
                  onClick={handleSaveApiKey}
                  className="btn btn-primary flex-1"
                  disabled={!apiKeyInput.trim()}
                >
                  💾 Save Key
                </button>
                {apiKeyStatus === 'valid' && (
                  <button
                    onClick={handleClearApiKey}
                    className="btn btn-secondary"
                  >
                    🗑 Clear
                  </button>
                )}
              </div>
              {apiKeyStatus === 'valid' && (
                <p className="text-sm text-green-400 mt-4 text-center">✅ API key is configured and ready.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="header">
        <div className="header-content max-w-content mx-auto px-4">
          <div className="logo">
            <span className="logo-icon">⚙</span>
            <span className="logo-text">ATS<span className="text-accent">Auditor</span></span>
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => {
                setApiKeyInput('')
                setShowSettings(true)
              }}
              className={`flex items-center gap-2 text-sm transition-colors ${apiKeyStatus === 'valid' ? 'text-gray-300 hover:text-white' : 'text-amber-400 hover:text-amber-300 animate-pulse'}`}
            >
              <Settings size={16} />
              {apiKeyStatus === 'valid' ? 'API Key ✓' : 'Set API Key'}
            </button>
            <button
              onClick={() => setShowMasterProfile(true)}
              className="flex items-center gap-2 text-sm text-gray-300 hover:text-white transition-colors"
            >
              <Database size={16} />
              {masterProfile ? 'Editar Perfil Maestro' : 'Configurar Perfil Maestro'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content max-w-content mx-auto px-4 py-8">
        <div className="hero-section text-center mb-6">
          <h1>Maximiza tu <span className="text-accent">Tasa de Conversión</span></h1>
          <p className="mt-4">Ingeniería inversa de algoritmos de selección. Puntaje ATS &gt;95%.</p>
        </div>

        {/* Control Panel */}
        <div className="control-panel card mb-6">
          <div className="control-grid">
            {/* Application Mode */}
            <div className="control-group">
              <label className="label">Estrategia</label>
              <div className="button-group">
                <button
                  className={`btn ${!isTailoredMode ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setIsTailoredMode(false)}
                >
                  🔍 Auditoría
                </button>
                <button
                  className={`btn ${isTailoredMode ? 'btn-primary bg-purple-600 hover:bg-purple-700 border-purple-500' : 'btn-secondary'}`}
                  onClick={() => {
                    if (!masterProfile) {
                      if (confirm('Para usar "Smart Match" necesitas configurar tu Perfil Maestro primero. ¿Configurar ahora?')) {
                        setShowMasterProfile(true)
                      }
                      return
                    }
                    setIsTailoredMode(true)
                  }}
                >
                  ✨ Smart Match
                </button>
              </div>
            </div>
          </div>
        </div>


        {/* Input Section */}
        <div className="input-section">

          {/* Smart Match Brand Options */}
          {isTailoredMode && (
            <div className="card mb-6 animate-fade-in border-l-4 border-purple-500">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  🏢 Identidad Corporativa <span className="text-xs bg-purple-900 text-purple-200 px-2 py-1 rounded-full">New</span>
                </h3>
                <label className="flex items-center cursor-pointer">
                  <span className="mr-3 text-sm text-gray-300">Activar Brand Match</span>
                  <div className="relative">
                    <input type="checkbox" className="sr-only" checked={isBrandMatch} onChange={(e) => setIsBrandMatch(e.target.checked)} />
                    <div className={`block w-14 h-8 rounded-full transition-colors ${isBrandMatch ? 'bg-purple-600' : 'bg-gray-600'}`}></div>
                    <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${isBrandMatch ? 'transform translate-x-6' : ''}`}></div>
                  </div>
                </label>
              </div>

              {isBrandMatch && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 animate-fade-in">
                  <div>
                    <label className="label">Nombre de la Empresa (Para Auto-Contexto)</label>
                    <input
                      type="text"
                      className="w-full bg-black/50 border border-gray-600 rounded p-2 text-white focus:border-purple-500 outline-none"
                      placeholder="Ej: Spotify, Google, Startup X..."
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">Referencia Visual (Max 5 imágenes)</label>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className={`w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-900 file:text-purple-200 hover:file:bg-purple-800 ${companyAssets.length >= 5 ? 'opacity-50 cursor-not-allowed' : ''}`}
                        onChange={handleBrandAssetUpload}
                        disabled={companyAssets.length >= 5}
                      />
                    </div>

                    {/* Image Previews */}
                    {companyAssets.length > 0 && (
                      <div className="grid grid-cols-5 gap-2 mt-2">
                        {companyAssets.map((asset, idx) => (
                          <div key={idx} className="relative group aspect-square">
                            <img src={asset} alt={`Asset ${idx}`} className="w-full h-full object-cover rounded border border-gray-600" />
                            <button
                              onClick={() => removeAsset(idx)}
                              className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-gray-500 mt-1">{companyAssets.length}/5 imágenes subidas</p>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="input-grid">
            {/* Resume Input - Hidden in Tailored Mode */}
            {!isTailoredMode && (
              <div className="card animate-fade-in">
                <label className="label">Tu CV Actual</label>
                <textarea
                  className="textarea"
                  placeholder="Pega el contenido de tu CV aquí o arrastra un archivo..."
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  rows={12}
                />
                <div className="upload-hint mt-4 text-muted text-center">
                  <span className="mono">📄 Soporta: .txt, .pdf, .docx</span>
                </div>
              </div>
            )}

            {/* Job Description Input - Expanded in Tailored Mode */}
            <div className={`card ${isTailoredMode ? 'col-span-2' : ''} animate-fade-in`}>
              <label className="label">
                {isTailoredMode ? '🎯 Pega la Oferta de Trabajo (Job Description)' : 'Descripción del Puesto (Opcional)'}
              </label>
              <textarea
                className="textarea"
                placeholder={isTailoredMode
                  ? "Pega aquí la descripción completa de la vacante. La IA extraerá las palabras clave y adaptará tu Perfil Maestro para esta oferta específica..."
                  : "Pega la descripción del puesto objetivo para optimización específica..."
                }
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={12}
              />
              <div className="upload-hint mt-4 text-muted text-center">
                <span className="mono">🎯 A mayor detalle, mejor "match"</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="text-center mt-6">
            {isTailoredMode ? (
              <button
                className={`btn btn-primary btn-large bg-purple-600 hover:bg-purple-700 border-purple-500 ${isTailoring ? 'animate-pulse' : ''}`}
                onClick={handleGenerateTailoredCV}
                disabled={!jobDescription.trim() || isTailoring}
              >
                {isTailoring ? (
                  <>
                    <span className="spinner"></span>
                    Creando CV a Medida...
                  </>
                ) : (
                  <>
                    <span className="mr-2">✨</span>
                    GENERAR CV A MEDIDA
                  </>
                )}
              </button>
            ) : (
              <button
                className={`btn btn-primary btn-large ${isAnalyzing ? 'animate-pulse' : ''}`}
                onClick={handleAnalyze}
                disabled={!resumeText.trim() || isAnalyzing}
              >
                {isAnalyzing ? (
                  <>
                    <span className="spinner"></span>
                    Ejecutando Simulación ATS...
                  </>
                ) : (
                  <>
                    <span>🔬</span>
                    INICIAR AUDITORÍA
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Visual CV Generator Section - Only show when NOT in Tailored Mode initially, or after generation */}
        {!isTailoredMode && (
          <div className="visual-generator-section card mt-8">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold">
                <span className="text-accent">✨</span> Visualizador Premium
              </h2>
              <p className="text-muted mt-2">
                Sube tu CV en PDF y genera una versión visualmente impactante con IA
              </p>
            </div>

            {/* PDF Upload Area */}
            <div
              className={`pdf-dropzone ${pdfFile ? 'has-file' : ''} ${isExtractingPdf ? 'loading' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag-over') }}
              onDragLeave={(e) => { e.currentTarget.classList.remove('drag-over') }}
              onDrop={(e) => {
                e.preventDefault()
                e.currentTarget.classList.remove('drag-over')
                const file = e.dataTransfer.files[0]
                if (file) handlePdfUpload(file)
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handlePdfUpload(file)
                }}
              />

              {isExtractingPdf ? (
                <div className="dropzone-content">
                  <div className="spinner-large"></div>
                  <p className="mt-4">Extrayendo contenido del PDF...</p>
                </div>
              ) : pdfFile ? (
                <div className="dropzone-content">
                  <span className="file-icon">📄</span>
                  <p className="file-name mt-2">{pdfFile.name}</p>
                  <p className="text-muted text-sm mt-1">Click para cambiar archivo</p>
                </div>
              ) : (
                <div className="dropzone-content">
                  <span className="upload-icon">📤</span>
                  <p className="mt-4">Arrastra tu CV aquí o haz click para seleccionar</p>
                  <p className="text-muted text-sm mt-2">Formato: PDF</p>
                </div>
              )}
            </div>

            {/* Theme Picker Toggle */}
            <div className="theme-picker-section mt-6">
              <button
                className="btn btn-secondary w-full flex items-center justify-between"
                onClick={() => setShowThemePicker(!showThemePicker)}
                style={{ padding: '12px 20px' }}
              >
                <span className="flex items-center gap-2">
                  <span>🎨</span>
                  <span>Elegir Temas Visuales</span>
                  {selectedThemeNames.length > 0 && (
                    <span className="badge badge-accent" style={{ fontSize: '11px' }}>
                      {selectedThemeNames.length}/3 seleccionados
                    </span>
                  )}
                </span>
                <span style={{ transform: showThemePicker ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s' }}>▼</span>
              </button>

              {showThemePicker && (
                <div className="theme-picker-grid mt-4 animate-fade-in">
                  <p className="text-muted text-sm text-center mb-4">
                    Selecciona <strong>3 temas</strong> para generar tus CVs, o deja vacío para selección aleatoria.
                    {selectedThemeNames.length > 0 && selectedThemeNames.length < 3 && (
                      <span className="text-warning"> — Faltan {3 - selectedThemeNames.length} tema(s)</span>
                    )}
                  </p>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                    gap: '10px'
                  }}>
                    {CV_THEMES.map((theme) => {
                      const isSelected = selectedThemeNames.includes(theme.name)
                      const isDisabled = !isSelected && selectedThemeNames.length >= 3
                      return (
                        <div
                          key={theme.name}
                          onClick={() => !isDisabled && toggleThemeSelection(theme.name)}
                          style={{
                            border: isSelected ? `2px solid ${theme.colors.accent}` : '1px solid #333',
                            borderRadius: '8px',
                            padding: '10px 14px',
                            cursor: isDisabled ? 'not-allowed' : 'pointer',
                            opacity: isDisabled ? 0.4 : 1,
                            background: isSelected ? 'rgba(255,255,255,0.05)' : 'transparent',
                            transition: 'all 0.2s ease',
                            position: 'relative'
                          }}
                        >
                          {isSelected && (
                            <span style={{
                              position: 'absolute', top: '-6px', right: '-6px',
                              background: theme.colors.accent, color: '#fff',
                              borderRadius: '50%', width: '20px', height: '20px',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: '11px', fontWeight: 700
                            }}>✓</span>
                          )}
                          <div style={{ display: 'flex', gap: '6px', marginBottom: '6px' }}>
                            <span style={{ width: '14px', height: '14px', borderRadius: '3px', background: theme.colors.primary, border: '1px solid rgba(255,255,255,0.1)' }} />
                            <span style={{ width: '14px', height: '14px', borderRadius: '3px', background: theme.colors.accent }} />
                            <span style={{ width: '14px', height: '14px', borderRadius: '3px', background: theme.colors.background, border: '1px solid rgba(255,255,255,0.1)' }} />
                          </div>
                          <div style={{ fontSize: '12px', fontWeight: 600, color: '#e0e0e0' }}>
                            {theme.displayName}
                          </div>
                          <div style={{ fontSize: '10px', color: '#888', marginTop: '2px', fontFamily: theme.fonts.heading.split(',')[0] }}>
                            {theme.fonts.heading.split(',')[0].replace(/'/g, '')}
                          </div>
                        </div>
                      )
                    })}

                    {/* ✨ AI Original Theme — special card */}
                    {(() => {
                      const isSelected = selectedThemeNames.includes(AI_ORIGINAL_THEME_ID)
                      const isDisabled = !isSelected && selectedThemeNames.length >= 3
                      return (
                        <div
                          key="ai-original"
                          onClick={() => !isDisabled && toggleThemeSelection(AI_ORIGINAL_THEME_ID)}
                          style={{
                            border: isSelected ? '2px solid #C9A227' : '1px dashed #555',
                            borderRadius: '8px',
                            padding: '10px 14px',
                            cursor: isDisabled ? 'not-allowed' : 'pointer',
                            opacity: isDisabled ? 0.4 : 1,
                            background: isSelected
                              ? 'linear-gradient(135deg, rgba(201,162,39,0.15), rgba(139,92,246,0.10))'
                              : 'linear-gradient(135deg, rgba(201,162,39,0.05), rgba(139,92,246,0.03))',
                            transition: 'all 0.2s ease',
                            position: 'relative'
                          }}
                        >
                          {isSelected && (
                            <span style={{
                              position: 'absolute', top: '-6px', right: '-6px',
                              background: 'linear-gradient(135deg, #C9A227, #8B5CF6)', color: '#fff',
                              borderRadius: '50%', width: '20px', height: '20px',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: '11px', fontWeight: 700
                            }}>✓</span>
                          )}
                          <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center' }}>
                            <span style={{ fontSize: '18px', lineHeight: 1 }}>✨</span>
                            <span style={{
                              width: '14px', height: '14px', borderRadius: '50%',
                              background: 'conic-gradient(#C9A227, #8B5CF6, #06B6D4, #C9A227)',
                              border: '1px solid rgba(255,255,255,0.1)'
                            }} />
                            <span style={{ fontSize: '9px', color: '#C9A227', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase' as const }}>NUEVO</span>
                          </div>
                          <div style={{ fontSize: '12px', fontWeight: 600, color: '#e0e0e0' }}>
                            Tema Original IA
                          </div>
                          <div style={{ fontSize: '10px', color: '#999', marginTop: '2px', fontStyle: 'italic' }}>
                            La IA inventa un diseño único
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                  {selectedThemeNames.length > 0 && (
                    <div className="text-center mt-3">
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelectedThemeNames([])}
                        style={{ fontSize: '11px' }}
                      >
                        ✕ Limpiar Selección
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Generate Visual CV Button */}
            <div className="text-center mt-6">
              <button
                className={`btn btn-primary btn-large ${isGeneratingVisual ? 'animate-pulse' : ''}`}
                onClick={handleGenerateVisualCV}
                disabled={(!pdfText && !resumeText.trim()) || isGeneratingVisual || (selectedThemeNames.length > 0 && selectedThemeNames.length < 3)}
              >
                {isGeneratingVisual ? (
                  <>
                    <span className="spinner"></span>
                    Generando CV Premium...
                  </>
                ) : (
                  <>
                    <span>🎨</span>
                    {selectedThemeNames.length === 3
                      ? `GENERAR CON ${selectedThemeNames.length} TEMAS`
                      : 'GENERAR CV VISUAL (ALEATORIO)'
                    }
                  </>
                )}
              </button>
            </div>

            {/* Generated Visual CV Results — 3 Theme Cards */}
            {generatedLayouts.length > 0 && (
              <div className="visual-results mt-8 animate-fade-in">
                <h3 className="text-lg font-bold text-center mb-2">🎨 Elige tu Diseño Favorito</h3>
                <p className="text-muted text-center mb-6">
                  Hemos generado <strong>{generatedLayouts.length} variantes</strong> con temas diferentes. Click para previsualizar.
                </p>

                {/* Theme Selector Cards */}
                <div className="theme-selector-grid">
                  {generatedLayouts.map((layout, index) => (
                    <div
                      key={index}
                      className={`theme-card ${selectedLayoutIndex === index ? 'theme-card--selected' : ''}`}
                      onClick={() => {
                        setSelectedLayoutIndex(index)
                      }}
                    >
                      <div
                        className="theme-card__color-bar"
                        style={{ background: `linear-gradient(135deg, ${layout.themeColors.primary}, ${layout.themeColors.accent})` }}
                      />
                      <div className="theme-card__body">
                        <span className="theme-card__name">{layout.themeName}</span>
                        <div className="theme-card__colors">
                          <span className="theme-card__swatch" style={{ background: layout.themeColors.primary }} />
                          <span className="theme-card__swatch" style={{ background: layout.themeColors.accent }} />
                        </div>
                      </div>
                      {selectedLayoutIndex === index && (
                        <span className="theme-card__check">✓</span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Expanded Preview of Selected Layout */}
                <div className="expanded-preview mt-6">
                  <div className="expanded-preview__header">
                    <span>💻 Vista Previa — <strong>{generatedLayouts[selectedLayoutIndex]?.themeName}</strong></span>
                    <div className="expanded-preview__actions">
                      <button
                        className="btn btn-sm"
                        onClick={() => copyToClipboard(generatedLayouts[selectedLayoutIndex]?.html || '')}
                      >
                        📋 Copiar HTML
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={handleDownloadSelectedLayout}
                      >
                        📥 Descargar HTML
                      </button>
                    </div>
                  </div>
                  <div className="html-preview">
                    <iframe
                      srcDoc={generatedLayouts[selectedLayoutIndex]?.html || ''}
                      title="CV Preview"
                      className="cv-preview-iframe"
                      sandbox="allow-same-origin"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="card error-card mt-6 text-center">
            <h4 className="text-error">❌ Error en el Análisis</h4>
            <p className="mt-2">{error}</p>
            <button className="btn btn-secondary mt-4" onClick={() => setError(null)}>
              Intentar de nuevo
            </button>
          </div>
        )}

        {/* Results Section */}
        {result && (
          <div className="results-section mt-8 animate-fade-in">
            {/* Score Card */}
            <div className="card score-card text-center mb-6">
              <span className="label">Resume Score</span>
              <div className="score-display">{result.score}/100</div>
              <div className="score-badges mt-4">
                <span className={`badge ${result.fPatternPass ? 'badge-success' : 'badge-error'}`}>
                  {result.fPatternPass ? '✓' : '✗'} F-Pattern
                </span>
                <span className={`badge ${result.parsingIssues.length === 0 ? 'badge-success' : 'badge-warning'}`}>
                  {result.parsingIssues.length === 0 ? '✓' : '⚠'} ATS Parsing
                </span>
                <span className={`badge ${result.xyzComplianceScore >= 60 ? 'badge-success' : result.xyzComplianceScore >= 30 ? 'badge-warning' : 'badge-error'}`}>
                  {result.xyzComplianceScore}% Fórmula XYZ
                </span>
              </div>
              {/* Sector Fit */}
              {result.sectorFit && (
                <div className="mt-3">
                  <span className="badge badge-accent">🏭 {result.sectorFit}</span>
                </div>
              )}
              {/* Summary */}
              {result.summary.length > 0 && (
                <div className="summary-section mt-6">
                  <ul className="summary-list">
                    {result.summary.map((item, i) => (
                      <li key={i} className="summary-item">{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Issues Grid */}
            <div className="issues-grid">
              {/* Fatal Errors (highest priority) */}
              {result.fatalErrors && result.fatalErrors.length > 0 && (
                <div className="card issue-card" style={{ borderColor: '#ef4444', borderWidth: 2 }}>
                  <h4 className="text-error">🚨 Errores Fatales (Resolver Primero)</h4>
                  <p className="text-muted mt-2 text-sm">Estos problemas causan rechazo inmediato.</p>
                  <ul className="issue-list mt-4">
                    {result.fatalErrors.map((error, i) => (
                      <li key={i} className="issue-item" style={{ color: '#ef4444' }}>🔴 {error}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Strengths (positive feedback) */}
              {result.strengthHighlights && result.strengthHighlights.length > 0 && (
                <div className="card issue-card" style={{ borderColor: '#22c55e' }}>
                  <h4 className="text-success">✅ Fortalezas Detectadas</h4>
                  <p className="text-muted mt-2 text-sm">Lo que tu CV ya hace bien.</p>
                  <ul className="issue-list mt-4">
                    {result.strengthHighlights.map((strength, i) => (
                      <li key={i} className="issue-item" style={{ color: '#22c55e' }}>💪 {strength}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Red Flags */}
              {result.redFlags.length > 0 && (
                <div className="card issue-card">
                  <h4 className="text-error">🚩 Red Flags (Clichés y Frases Débiles)</h4>
                  <ul className="issue-list mt-4">
                    {result.redFlags.map((flag, i) => (
                      <li key={i} className="issue-item">{flag}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Missing Metrics - Interrogation Mode */}
              {result.missingMetrics.length > 0 && (
                <div className="card issue-card interrogation-card">
                  <h4 className="text-warning">⚠ Métricas Faltantes (Preguntas para ti)</h4>
                  <p className="text-muted mt-2 text-sm">Necesito números. Cada logro debe tener métricas ($, %, tiempo).</p>
                  <ul className="issue-list mt-4">
                    {result.missingMetrics.map((metric, i) => (
                      <li key={i} className="issue-item metric-question">
                        <span className="mono">{metric.question}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Suggestions */}
              {result.suggestions.length > 0 && (
                <div className="card issue-card">
                  <h4 className="text-success">💡 Transformaciones Sugeridas (Fórmula XYZ)</h4>
                  <ul className="issue-list mt-4">
                    {result.suggestions.map((suggestion, i) => (
                      <li key={i} className="issue-item suggestion-item">
                        <div className="suggestion-original">"{suggestion.original}"</div>
                        <div className="suggestion-arrow">→</div>
                        <div className="suggestion-replacement">{suggestion.replacement}</div>
                        <div className="suggestion-reason text-muted">{suggestion.reason}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Certification Gaps */}
              {result.certificationGaps && result.certificationGaps.length > 0 && (
                <div className="card issue-card" style={{ borderColor: '#a78bfa' }}>
                  <h4 style={{ color: '#a78bfa' }}>🎓 Certificaciones Recomendadas</h4>
                  <p className="text-muted mt-2 text-sm">Certificaciones que potenciarían tu perfil.</p>
                  <ul className="issue-list mt-4">
                    {result.certificationGaps.map((cert, i) => (
                      <li key={i} className="issue-item" style={{ color: '#a78bfa' }}>📜 {cert}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Optimized CV Display (for Optimization mode) */}
            {result.optimizedCV && (
              <div className="card optimized-cv-card mt-6">
                <h4 className="text-accent">📄 CV Optimizado</h4>
                <p className="text-muted text-sm mt-2">
                  Versión reescrita con verbos de poder y métricas. Revisa los marcadores [DATO FALTANTE] y completa la información.
                </p>
                <div className="flex gap-4 mt-4">
                  <button
                    className="btn btn-primary flex-1"
                    onClick={() => {
                      downloadAsFile(result.optimizedCV!, 'CV_Optimizado.md', 'text/markdown')
                    }}
                  >
                    📥 Descargar Markdown
                  </button>
                  <button
                    className="btn btn-secondary flex-1"
                    onClick={() => {
                      copyToClipboard(result.optimizedCV!).then(() => alert('CV copiado'))
                    }}
                  >
                    📋 Copiar Texto
                  </button>
                </div>
                <div className="optimized-cv-container mt-4 relative group">
                  <textarea
                    className="w-full bg-black border border-gray-700 rounded p-4 text-gray-300 font-mono text-sm focus:border-accent outline-none"
                    style={{ height: '600px', minHeight: '600px' }}
                    value={result.optimizedCV}
                    onChange={(e) => setResult({ ...result, optimizedCV: e.target.value })}
                  />
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-2 rounded text-xs text-gray-400 pointer-events-none">
                    ✏️ Editable
                  </div>
                </div>
              </div>
            )}

            {/* Layout Generator Action */}
            <div className="layout-generator-section text-center mt-8 p-6 bg-darker rounded-lg border border-accent">
              <h3 className="text-lg font-bold mb-2">🎨 Visualización "Nano Banana"</h3>
              <p className="text-muted text-sm mb-4">Genera una distribución visual ATS-Friendly usando Gemini 3 Flash.</p>

              <button
                className={`btn btn-primary ${isGeneratingLayout ? 'animate-pulse' : ''}`}
                onClick={handleGenerateLayout}
                disabled={isGeneratingLayout}
              >
                {isGeneratingLayout ? 'Generando Diseño...' : '✨ Generar Distribución Visual'}
              </button>

              {/* Generated Layout Display */}
              {layoutHtml && (
                <div className="generated-layout mt-6 animate-fade-in text-left bg-white text-black p-8 rounded shadow-lg overflow-auto max-h-[800px]">
                  <div className="flex justify-between items-center mb-4 border-b pb-2">
                    <span className="text-sm font-bold text-gray-500">Vista Previa HTML</span>
                    <button
                      className="text-sm text-blue-600 hover:underline"
                      onClick={() => downloadAsFile(layoutHtml, 'cv_layout.html', 'text/html')}
                    >
                      Descargar HTML
                    </button>
                  </div>
                  <div dangerouslySetInnerHTML={{ __html: layoutHtml }} />
                </div>
              )}
            </div>

            <div className="export-actions text-center mt-8">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  const report = generateAuditReport(result, geoTarget)
                  downloadAsFile(report, 'ATS_Audit_Report.md', 'text/markdown')
                }}
              >
                📥 Descargar Reporte
              </button>
              <button
                className="btn btn-secondary ml-4"
                onClick={() => {
                  const report = generateAuditReport(result, geoTarget)
                  copyToClipboard(report).then(() => alert('Reporte copiado al portapapeles'))
                }}
              >
                📋 Copiar Reporte
              </button>
            </div>
          </div>
        )
        }
      </main >

      {/* Footer */}
      < footer className="footer" >
        <div className="max-w-content mx-auto px-4 text-center">
          <p className="mono text-muted text-sm">
            Playbook de Optimización de CV 2025-2026 // Arquitecto de Talento Algorítmico
          </p>
        </div>
      </footer >
    </div >
  )
}

export default App
